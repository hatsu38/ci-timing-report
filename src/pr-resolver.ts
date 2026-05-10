import * as core from '@actions/core'
import type { Octokit, RepoRef } from './github-client'

export async function resolvePullRequestNumber(
  octokit: Octokit,
  ref: RepoRef,
  headSha: string,
  explicit: number | null,
): Promise<number | null> {
  if (explicit !== null) return explicit

  const { data } = await octokit.rest.repos.listPullRequestsAssociatedWithCommit({
    owner: ref.owner,
    repo: ref.repo,
    commit_sha: headSha,
  })

  if (data.length === 0) {
    core.info(`No pull request found for commit ${headSha}.`)
    return null
  }

  // Prefer an open PR when multiple PRs reference the same commit (e.g., a
  // merged backport). Falling back to the first entry keeps the resolver
  // useful on closed-only matches.
  const chosen = data.find((pr) => pr.state === 'open') ?? data[0]
  if (data.length > 1) {
    core.info(
      `Multiple pull requests reference ${headSha}; selecting #${chosen.number} (state=${chosen.state}).`,
    )
  }
  return chosen.number
}
