import { buildInterpolator, type TranslationTable } from './translator'

export const en: TranslationTable = {
  title: buildInterpolator('CI Timing Report'),
  total_duration: buildInterpolator('**Total CI duration: {duration}**'),
  workflow_overview: buildInterpolator('### Workflow overview'),
  job_list: buildInterpolator('#### Jobs'),
  step_details: buildInterpolator('Step details'),
  total_row_label: buildInterpolator('**Total**'),
  not_executed: buildInterpolator('not executed'),
  unmeasurable: buildInterpolator('unmeasurable'),
  table_header_workflow: buildInterpolator('Workflow'),
  table_header_result: buildInterpolator('Result'),
  table_header_duration: buildInterpolator('Duration'),
  table_header_job: buildInterpolator('Job'),
  table_header_step: buildInterpolator('Step'),
  duration_hms: buildInterpolator('{hours}h {minutes}m {seconds}s'),
  duration_ms: buildInterpolator('{minutes}m {seconds}s'),
  duration_s: buildInterpolator('{seconds}s'),
}
