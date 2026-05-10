import type { Language, WorkflowJob } from '../types'
import { diffSeconds, formatDuration, toEpochSeconds } from '../analyzers/duration-calculator'
import type { RunsByWorkflow } from '../analyzers/pending-detector'
import { translate } from '../i18n'
import { conclusionIcon } from './icons'
import { renderWorkflowSection } from './workflow-section'

export interface RenderInput {
  trackedWorkflows: string[]
  runsByWorkflow: RunsByWorkflow
  jobsByRunId: Map<number, WorkflowJob[]>
  language: Language
}

export interface RenderResult {
  markdown: string
  totalDurationSeconds: number
}

export function renderReport(input: RenderInput): RenderResult {
  const { trackedWorkflows, runsByWorkflow, jobsByRunId, language } = input

  const summaryRows: string[] = []
  summaryRows.push(
    `| ${translate(language, 'table_header_workflow')} | ${translate(
      language,
      'table_header_result',
    )} | ${translate(language, 'table_header_duration')} |`,
  )
  summaryRows.push('|:--|:--|:--|')

  const detailSections: string[] = []
  let overallStart: number | null = null
  let overallEnd: number | null = null

  for (const name of trackedWorkflows) {
    const run = runsByWorkflow[name]
    if (!run) {
      summaryRows.push(`| ${name} | - | ${translate(language, 'not_executed')} |`)
      continue
    }

    const startEpoch = toEpochSeconds(run.created_at)
    const endEpoch = toEpochSeconds(run.updated_at)
    if (startEpoch !== null && (overallStart === null || startEpoch < overallStart)) {
      overallStart = startEpoch
    }
    if (endEpoch !== null && (overallEnd === null || endEpoch > overallEnd)) {
      overallEnd = endEpoch
    }

    const runDuration = diffSeconds(run.created_at, run.updated_at)
    const runDurationFmt = formatDuration(runDuration, language)
    const icon = conclusionIcon(run.conclusion)
    summaryRows.push(`| [${name}](${run.html_url}) | ${icon} | ${runDurationFmt} |`)

    const jobs = jobsByRunId.get(run.id) ?? []
    if (jobs.length === 0) continue

    detailSections.push(renderWorkflowSection({ run, jobs, language }))
  }

  const totalDurationSeconds =
    overallStart !== null && overallEnd !== null && overallEnd > overallStart
      ? overallEnd - overallStart
      : 0
  const totalDurationFmt =
    overallStart !== null && overallEnd !== null && overallEnd >= overallStart
      ? formatDuration(totalDurationSeconds, language)
      : translate(language, 'unmeasurable')

  const out: string[] = []
  out.push(`## ${translate(language, 'title')}`)
  out.push('')
  out.push(translate(language, 'total_duration', { duration: totalDurationFmt }))
  out.push('')
  out.push(translate(language, 'workflow_overview'))
  out.push('')
  out.push(summaryRows.join('\n'))
  out.push('')
  out.push('---')
  out.push('')
  if (detailSections.length > 0) {
    out.push(detailSections.join('\n'))
  }

  return {
    markdown: out.join('\n').replace(/\n+$/, '') + '\n',
    totalDurationSeconds,
  }
}
