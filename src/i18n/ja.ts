import { buildInterpolator, type TranslationTable } from './translator'

export const ja: TranslationTable = {
  title: buildInterpolator('CI Timing Report'),
  total_duration: buildInterpolator('**CI全体の実行時間: {duration}**'),
  workflow_overview: buildInterpolator('### ワークフロー概要'),
  job_list: buildInterpolator('#### ジョブ一覧'),
  step_details: buildInterpolator('ステップ詳細'),
  total_row_label: buildInterpolator('**合計**'),
  not_executed: buildInterpolator('未実行'),
  unmeasurable: buildInterpolator('計測不可'),
  table_header_workflow: buildInterpolator('ワークフロー'),
  table_header_result: buildInterpolator('結果'),
  table_header_duration: buildInterpolator('実行時間'),
  table_header_job: buildInterpolator('ジョブ'),
  table_header_step: buildInterpolator('ステップ'),
  duration_hms: buildInterpolator('{hours}時間{minutes}分{seconds}秒'),
  duration_ms: buildInterpolator('{minutes}分{seconds}秒'),
  duration_s: buildInterpolator('{seconds}秒'),
}
