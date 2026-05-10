import type { Language, WorkflowJob, WorkflowJobStep, WorkflowRun } from '../types'
import { diffSeconds, formatDuration } from '../analyzers/duration-calculator'
import { translate } from '../i18n'
import { conclusionIcon } from './icons'

const JOB_HEADER_THRESHOLD = 10

export interface WorkflowSectionInput {
  run: WorkflowRun
  jobs: WorkflowJob[]
  language: Language
}

export function renderWorkflowSection({ run, jobs, language }: WorkflowSectionInput): string {
  const runDuration = diffSeconds(run.created_at, run.updated_at)
  const runDurationFmt = formatDuration(runDuration, language)
  const runIcon = conclusionIcon(run.conclusion)

  const lines: string[] = []
  lines.push('')
  lines.push('<details>')
  lines.push(`<summary><strong>${run.name}</strong> ${runIcon} ${runDurationFmt}</summary>`)
  lines.push('')

  if (jobs.length > JOB_HEADER_THRESHOLD) {
    lines.push(translate(language, 'job_list'))
    lines.push('')
  }

  lines.push(renderJobsTable(jobs, language))

  const stepDetails = renderStepDetails(jobs, language)
  if (stepDetails) {
    lines.push('<details>')
    lines.push(`<summary>${translate(language, 'step_details')}</summary>`)
    lines.push('')
    lines.push(stepDetails)
    lines.push('</details>')
  }

  lines.push('</details>')
  return lines.join('\n')
}

function renderJobsTable(jobs: WorkflowJob[], language: Language): string {
  const rows: string[] = []
  rows.push(
    `| ${translate(language, 'table_header_job')} | ${translate(
      language,
      'table_header_result',
    )} | ${translate(language, 'table_header_duration')} |`,
  )
  rows.push('|:--|:--|:--|')

  let totalSeconds = 0
  for (const job of jobs) {
    const dur = diffSeconds(job.started_at, job.completed_at)
    totalSeconds += dur
    const icon = conclusionIcon(job.conclusion)
    const label = job.html_url ? `[${job.name}](${job.html_url})` : job.name
    rows.push(`| ${label} | ${icon} | ${formatDuration(dur, language)} |`)
  }

  rows.push(
    `| ${translate(language, 'total_row_label')} | | **${formatDuration(totalSeconds, language)}** |`,
  )
  rows.push('')
  return rows.join('\n')
}

function renderStepDetails(jobs: WorkflowJob[], language: Language): string {
  const blocks: string[] = []
  for (const job of jobs) {
    if (job.conclusion === 'skipped') continue
    const stepRows = renderStepRows(job.steps, language)
    if (stepRows.length === 0) continue

    const jobIcon = conclusionIcon(job.conclusion)
    const jobDur = formatDuration(diffSeconds(job.started_at, job.completed_at), language)

    blocks.push('<details>')
    blocks.push(`<summary>${job.name} ${jobIcon} ${jobDur}</summary>`)
    blocks.push('')
    blocks.push(
      `| ${translate(language, 'table_header_step')} | ${translate(
        language,
        'table_header_duration',
      )} |`,
    )
    blocks.push('|:--|:--|')
    for (const row of stepRows) {
      blocks.push(row)
    }
    blocks.push('')
    blocks.push('</details>')
    blocks.push('')
  }
  return blocks.join('\n').trimEnd()
}

function renderStepRows(steps: WorkflowJobStep[], language: Language): string[] {
  const rows: string[] = []
  for (const step of steps) {
    if (step.conclusion === 'skipped') continue
    if (!step.started_at) continue
    const dur = diffSeconds(step.started_at, step.completed_at)
    const icon = conclusionIcon(step.conclusion)
    rows.push(`| ${icon} ${step.name} | ${formatDuration(dur, language)} |`)
  }
  return rows
}
