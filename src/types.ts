export type Conclusion =
  | 'success'
  | 'failure'
  | 'cancelled'
  | 'skipped'
  | 'timed_out'
  | 'action_required'
  | 'neutral'
  | 'startup_failure'
  | 'stale'
  | null

export type RunStatus =
  | 'queued'
  | 'in_progress'
  | 'completed'
  | 'pending'
  | 'waiting'
  | 'requested'
  | string

export interface WorkflowRun {
  id: number
  name: string
  status: RunStatus
  conclusion: Conclusion
  created_at: string
  updated_at: string
  html_url: string
}

export interface WorkflowJobStep {
  name: string
  status: string
  conclusion: Conclusion
  started_at: string | null
  completed_at: string | null
  number: number
}

export interface WorkflowJob {
  id: number
  name: string
  status: string
  conclusion: Conclusion
  started_at: string
  completed_at: string | null
  html_url: string | null
  steps: WorkflowJobStep[]
}

export type Language = 'en' | 'ja'
