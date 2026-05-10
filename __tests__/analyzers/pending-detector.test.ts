import {
  detectPendingWorkflows,
  selectLatestRunByWorkflow,
} from '../../src/analyzers/pending-detector'
import type { WorkflowRun } from '../../src/types'

function makeRun(partial: Partial<WorkflowRun> & Pick<WorkflowRun, 'id' | 'name'>): WorkflowRun {
  return {
    status: 'completed',
    conclusion: 'success',
    created_at: '2026-05-10T12:00:00Z',
    updated_at: '2026-05-10T12:10:00Z',
    html_url: `https://example.test/runs/${partial.id}`,
    ...partial,
  }
}

describe('selectLatestRunByWorkflow', () => {
  it('picks the newest run by created_at for each tracked workflow', () => {
    const runs: WorkflowRun[] = [
      makeRun({ id: 1, name: 'Build', created_at: '2026-05-10T12:00:00Z' }),
      makeRun({ id: 2, name: 'Build', created_at: '2026-05-10T13:00:00Z' }),
      makeRun({ id: 3, name: 'Test', created_at: '2026-05-10T12:30:00Z' }),
    ]
    const result = selectLatestRunByWorkflow(['Build', 'Test', 'Lint'], runs)
    expect(result.Build?.id).toBe(2)
    expect(result.Test?.id).toBe(3)
    expect(result.Lint).toBeUndefined()
  })

  it('returns an empty mapping when no runs match', () => {
    const result = selectLatestRunByWorkflow(['Build'], [])
    expect(result.Build).toBeUndefined()
  })
})

describe('detectPendingWorkflows', () => {
  it('marks workflows whose latest run is not completed as pending', () => {
    const runs = {
      Build: makeRun({ id: 1, name: 'Build', status: 'completed' }),
      Test: makeRun({ id: 2, name: 'Test', status: 'in_progress' }),
      Lint: makeRun({ id: 3, name: 'Lint', status: 'queued' }),
    }
    expect(detectPendingWorkflows(['Build', 'Test', 'Lint'], runs)).toEqual(['Test', 'Lint'])
  })

  it('treats workflows with no run as not-pending (matches existing Bash behavior)', () => {
    const runs = {
      Build: makeRun({ id: 1, name: 'Build', status: 'completed' }),
    }
    expect(detectPendingWorkflows(['Build', 'NeverRan'], runs)).toEqual([])
  })

  it('returns an empty array when every tracked workflow is completed', () => {
    const runs = {
      Build: makeRun({ id: 1, name: 'Build', status: 'completed' }),
      Test: makeRun({ id: 2, name: 'Test', status: 'completed', conclusion: 'failure' }),
    }
    expect(detectPendingWorkflows(['Build', 'Test'], runs)).toEqual([])
  })
})
