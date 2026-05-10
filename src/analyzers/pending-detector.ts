import type { WorkflowRun } from '../types'

export interface RunsByWorkflow {
  [workflowName: string]: WorkflowRun | undefined
}

export function selectLatestRunByWorkflow(
  trackedWorkflows: string[],
  runs: WorkflowRun[],
): RunsByWorkflow {
  const byName: RunsByWorkflow = {}
  for (const name of trackedWorkflows) {
    const candidates = runs.filter((r) => r.name === name)
    if (candidates.length === 0) continue
    candidates.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    byName[name] = candidates[0]
  }
  return byName
}

/**
 * 追跡対象 workflow のうち「実行は始まっているが、まだ完了していない」ものの名前を返す。
 *
 * 既存 Bash 版では `status != "completed"` のみで判定していたが、ここでは
 * pending と「未実行（そもそも run が無い）」を明確に区別する責務を持つ。
 *
 * 戻り値が空配列なら全ての追跡 workflow が確定状態にあり、Markdown を出してよい。
 */
export function detectPendingWorkflows(
  trackedWorkflows: string[],
  runsByWorkflow: RunsByWorkflow,
): string[] {
  const pending: string[] = []
  for (const name of trackedWorkflows) {
    const run = runsByWorkflow[name]
    // run 自体が無い場合は「未実行」として扱い pending には含めない（既存 Bash 版踏襲）
    if (!run) continue
    if (run.status !== 'completed') {
      pending.push(name)
    }
  }
  return pending
}
