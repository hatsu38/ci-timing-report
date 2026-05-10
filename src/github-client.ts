import * as github from '@actions/github'
import type { WorkflowJob, WorkflowRun } from './types'

export type Octokit = ReturnType<typeof github.getOctokit>

export interface RepoRef {
  owner: string
  repo: string
}

export interface AssociatedPullRequest {
  number: number
  state: 'open' | 'closed'
}

export interface IssueComment {
  id: number
  body?: string | null | undefined
  html_url?: string | null | undefined
}

export function parseRepository(repository: string): RepoRef {
  const [owner, repo] = repository.split('/')
  if (!owner || !repo) {
    throw new Error(`Invalid repository format: "${repository}". Expected "owner/repo".`)
  }
  return { owner, repo }
}

export async function listRunsForSha(
  octokit: Octokit,
  ref: RepoRef,
  headSha: string,
): Promise<WorkflowRun[]> {
  const runs = await octokit.paginate(octokit.rest.actions.listWorkflowRunsForRepo, {
    owner: ref.owner,
    repo: ref.repo,
    head_sha: headSha,
    per_page: 100,
  })
  return runs.map((r) => ({
    id: r.id,
    name: r.name ?? '',
    status: r.status ?? 'unknown',
    conclusion: r.conclusion as WorkflowRun['conclusion'],
    created_at: r.created_at,
    updated_at: r.updated_at,
    html_url: r.html_url,
  }))
}

export async function listJobsForRun(
  octokit: Octokit,
  ref: RepoRef,
  runId: number,
): Promise<WorkflowJob[]> {
  const jobs = await octokit.paginate(octokit.rest.actions.listJobsForWorkflowRun, {
    owner: ref.owner,
    repo: ref.repo,
    run_id: runId,
    per_page: 100,
  })
  return jobs.map((j) => ({
    id: j.id,
    name: j.name,
    status: j.status,
    conclusion: j.conclusion as WorkflowJob['conclusion'],
    started_at: j.started_at,
    completed_at: j.completed_at,
    html_url: j.html_url,
    steps: (j.steps ?? []).map((s) => ({
      name: s.name,
      status: s.status,
      conclusion: s.conclusion as WorkflowJob['conclusion'],
      started_at: s.started_at ?? null,
      completed_at: s.completed_at ?? null,
      number: s.number,
    })),
  }))
}

export async function listPullRequestsForCommit(
  octokit: Octokit,
  ref: RepoRef,
  commitSha: string,
): Promise<AssociatedPullRequest[]> {
  const { data } = await octokit.rest.repos.listPullRequestsAssociatedWithCommit({
    owner: ref.owner,
    repo: ref.repo,
    commit_sha: commitSha,
  })
  return data.map((pr) => ({
    number: pr.number,
    state: pr.state === 'open' ? 'open' : 'closed',
  }))
}

export async function listIssueComments(
  octokit: Octokit,
  ref: RepoRef,
  issueNumber: number,
): Promise<IssueComment[]> {
  return octokit.paginate(octokit.rest.issues.listComments, {
    owner: ref.owner,
    repo: ref.repo,
    issue_number: issueNumber,
    per_page: 100,
  })
}
