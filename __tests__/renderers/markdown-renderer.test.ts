import { renderReport } from '../../src/renderers/markdown-renderer'
import type { WorkflowJob, WorkflowRun } from '../../src/types'

function buildFixture() {
  const buildRun: WorkflowRun = {
    id: 1001,
    name: 'Build',
    status: 'completed',
    conclusion: 'success',
    created_at: '2026-05-10T12:00:00Z',
    updated_at: '2026-05-10T12:05:00Z',
    html_url: 'https://example.test/runs/1001',
  }
  const testRun: WorkflowRun = {
    id: 1002,
    name: 'Test',
    status: 'completed',
    conclusion: 'failure',
    created_at: '2026-05-10T12:01:00Z',
    updated_at: '2026-05-10T12:10:00Z',
    html_url: 'https://example.test/runs/1002',
  }

  const buildJobs: WorkflowJob[] = [
    {
      id: 9001,
      name: 'compile',
      status: 'completed',
      conclusion: 'success',
      started_at: '2026-05-10T12:00:30Z',
      completed_at: '2026-05-10T12:04:30Z',
      html_url: 'https://example.test/jobs/9001',
      steps: [
        {
          name: 'Set up job',
          status: 'completed',
          conclusion: 'success',
          started_at: '2026-05-10T12:00:30Z',
          completed_at: '2026-05-10T12:00:35Z',
          number: 1,
        },
        {
          name: 'Build artifacts',
          status: 'completed',
          conclusion: 'success',
          started_at: '2026-05-10T12:00:35Z',
          completed_at: '2026-05-10T12:04:30Z',
          number: 2,
        },
      ],
    },
  ]

  const testJobs: WorkflowJob[] = [
    {
      id: 9101,
      name: 'rspec',
      status: 'completed',
      conclusion: 'failure',
      started_at: '2026-05-10T12:01:30Z',
      completed_at: '2026-05-10T12:09:30Z',
      html_url: 'https://example.test/jobs/9101',
      steps: [
        {
          name: 'Run rspec',
          status: 'completed',
          conclusion: 'failure',
          started_at: '2026-05-10T12:01:30Z',
          completed_at: '2026-05-10T12:09:30Z',
          number: 1,
        },
      ],
    },
  ]

  return {
    runsByWorkflow: { Build: buildRun, Test: testRun },
    jobsByRunId: new Map<number, WorkflowJob[]>([
      [buildRun.id, buildJobs],
      [testRun.id, testJobs],
    ]),
  }
}

describe('renderReport', () => {
  it('renders a Japanese report matching the snapshot', () => {
    const { runsByWorkflow, jobsByRunId } = buildFixture()
    const result = renderReport({
      trackedWorkflows: ['Build', 'Test', 'Lint'],
      runsByWorkflow,
      jobsByRunId,
      language: 'ja',
    })
    expect(result.markdown).toMatchSnapshot()
    expect(result.totalDurationSeconds).toBe(600)
  })

  it('renders an English report matching the snapshot', () => {
    const { runsByWorkflow, jobsByRunId } = buildFixture()
    const result = renderReport({
      trackedWorkflows: ['Build', 'Test', 'Lint'],
      runsByWorkflow,
      jobsByRunId,
      language: 'en',
    })
    expect(result.markdown).toMatchSnapshot()
  })

  it('marks unknown workflows as not executed in the summary', () => {
    const { runsByWorkflow, jobsByRunId } = buildFixture()
    const { markdown } = renderReport({
      trackedWorkflows: ['Build', 'Test', 'Lint'],
      runsByWorkflow,
      jobsByRunId,
      language: 'ja',
    })
    expect(markdown).toContain('| Lint | - | 未実行 |')
  })

  it('reports unmeasurable when no run has timestamps', () => {
    const { markdown, totalDurationSeconds } = renderReport({
      trackedWorkflows: ['Build'],
      runsByWorkflow: {},
      jobsByRunId: new Map(),
      language: 'ja',
    })
    expect(markdown).toContain('計測不可')
    expect(totalDurationSeconds).toBe(0)
  })
})
