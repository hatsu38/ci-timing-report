export type TranslationParams = Record<string, string | number>

export type Translator = (params?: TranslationParams) => string

export interface TranslationTable {
  title: Translator
  total_duration: Translator
  workflow_overview: Translator
  job_list: Translator
  step_details: Translator
  total_row_label: Translator
  not_executed: Translator
  unmeasurable: Translator
  table_header_workflow: Translator
  table_header_result: Translator
  table_header_duration: Translator
  table_header_job: Translator
  table_header_step: Translator
  duration_hms: Translator
  duration_ms: Translator
  duration_s: Translator
}

function interpolate(template: string, params?: TranslationParams): string {
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (_, key: string) => {
    return Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : `{${key}}`
  })
}

export function buildInterpolator(template: string): Translator {
  return (params?: TranslationParams) => interpolate(template, params)
}
