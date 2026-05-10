import * as core from '@actions/core'
import { listPullRequestsForCommit, type Octokit, type RepoRef } from './github-client'

export async function resolvePullRequestNumber(
  octokit: Octokit,
  ref: RepoRef,
  headSha: string,
  explicit: number | null,
): Promise<number | null> {
  if (explicit !== null) return explicit

  const prs = await listPullRequestsForCommit(octokit, ref, headSha)
  if (prs.length === 0) {
    core.info(`No pull request found for commit ${headSha}.`)
    return null
  }

  // Prefer an open PR so we comment on the work-in-progress branch when the
  // same commit also lives on a closed/merged backport.
  const chosen = prs.find((pr) => pr.state === 'open') ?? prs[0]
  if (prs.length > 1) {
    core.info(
      `Multiple pull requests reference ${headSha}; selecting #${chosen.number} (state=${chosen.state}).`,
    )
  }
  return chosen.number
}
