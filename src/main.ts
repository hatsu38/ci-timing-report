import * as fs from 'fs/promises'
import * as path from 'path'
import * as core from '@actions/core'
import * as github from '@actions/github'
import { readInputs } from './inputs'
import { listJobsForRun, listRunsForSha, parseRepository } from './github-client'
import { detectPendingWorkflows, selectLatestRunByWorkflow } from './analyzers/pending-detector'
import { renderReport } from './renderers/markdown-renderer'
import { resolvePullRequestNumber } from './pr-resolver'
import { postComment } from './comment-poster'
import type { WorkflowJob } from './types'

export async function run(): Promise<void> {
  const inputs = readInputs()
  const ref = parseRepository(inputs.repository)
  const octokit = github.getOctokit(inputs.token)

  core.info(`Fetching runs for ${ref.owner}/${ref.repo} @ ${inputs.headSha}`)
  const runs = await listRunsForSha(octokit, ref, inputs.headSha)
  core.info(`Fetched ${runs.length} run(s) total.`)

  const runsByWorkflow = selectLatestRunByWorkflow(inputs.workflows, runs)
  const pending = detectPendingWorkflows(inputs.workflows, runsByWorkflow)

  if (pending.length > 0) {
    core.info(`Pending workflows detected: ${pending.join(', ')}. Skipping report.`)
    core.setOutput('pending', 'true')
    core.setOutput('markdown', '')
    core.setOutput('total-duration-seconds', '0')
    return
  }

  const runsToFetch = inputs.workflows
    .map((name) => runsByWorkflow[name])
    .filter((run): run is NonNullable<typeof run> => run !== undefined)
  const jobsForRuns = await Promise.all(
    runsToFetch.map((run) => listJobsForRun(octokit, ref, run.id)),
  )
  const jobsByRunId = new Map<number, WorkflowJob[]>(
    runsToFetch.map((run, idx) => [run.id, jobsForRuns[idx]]),
  )

  const { markdown, totalDurationSeconds } = renderReport({
    trackedWorkflows: inputs.workflows,
    runsByWorkflow,
    jobsByRunId,
    language: inputs.language,
  })

  core.setOutput('pending', 'false')
  core.setOutput('markdown', markdown)
  core.setOutput('total-duration-seconds', String(totalDurationSeconds))

  if (inputs.outputPath) {
    const outPath = path.resolve(inputs.outputPath)
    await fs.mkdir(path.dirname(outPath), { recursive: true })
    await fs.writeFile(outPath, markdown, 'utf8')
    core.info(`Wrote rendered markdown to ${outPath}`)
  }

  if (inputs.commentMode !== 'off') {
    const prNumber = await resolvePullRequestNumber(
      octokit,
      ref,
      inputs.headSha,
      inputs.prNumber,
    )
    if (prNumber === null) {
      core.info('Skipping comment post: no associated pull request.')
    } else {
      const result = await postComment({
        octokit,
        ref,
        prNumber,
        body: markdown,
        mode: inputs.commentMode,
        marker: inputs.commentMarker,
      })
      core.setOutput('comment-id', result.commentId !== null ? String(result.commentId) : '')
      core.setOutput('comment-url', result.url ?? '')
    }
  }
}

run().catch((error: unknown) => {
  if (error instanceof Error) {
    core.setFailed(error.message)
    if (error.stack) core.debug(error.stack)
  } else {
    core.setFailed(String(error))
  }
})
