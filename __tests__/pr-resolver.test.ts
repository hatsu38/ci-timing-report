import { resolvePullRequestNumber } from '../src/pr-resolver'
import type { Octokit, RepoRef } from '../src/github-client'

const ref: RepoRef = { owner: 'hatsu38', repo: 'ci-timing-report' }

interface FakePR {
  number: number
  state: 'open' | 'closed'
}

function makeOctokit(prs: FakePR[]) {
  const listPullRequestsAssociatedWithCommit = jest.fn(async () => ({ data: prs }))
  const octokit = {
    rest: {
      repos: { listPullRequestsAssociatedWithCommit },
    },
  } as unknown as Octokit
  return { octokit, listPullRequestsAssociatedWithCommit }
}

describe('resolvePullRequestNumber', () => {
  it('returns the explicit number without calling the API', async () => {
    const { octokit, listPullRequestsAssociatedWithCommit } = makeOctokit([])
    const result = await resolvePullRequestNumber(octokit, ref, 'sha', 12)
    expect(result).toBe(12)
    expect(listPullRequestsAssociatedWithCommit).not.toHaveBeenCalled()
  })

  it('returns null when no PR is associated with the commit', async () => {
    const { octokit } = makeOctokit([])
    expect(await resolvePullRequestNumber(octokit, ref, 'sha', null)).toBeNull()
  })

  it('returns the only associated PR', async () => {
    const { octokit } = makeOctokit([{ number: 7, state: 'open' }])
    expect(await resolvePullRequestNumber(octokit, ref, 'sha', null)).toBe(7)
  })

  it('prefers an open PR when multiple PRs reference the commit', async () => {
    const { octokit } = makeOctokit([
      { number: 1, state: 'closed' },
      { number: 2, state: 'open' },
      { number: 3, state: 'closed' },
    ])
    expect(await resolvePullRequestNumber(octokit, ref, 'sha', null)).toBe(2)
  })

  it('falls back to the first PR when none are open', async () => {
    const { octokit } = makeOctokit([
      { number: 8, state: 'closed' },
      { number: 9, state: 'closed' },
    ])
    expect(await resolvePullRequestNumber(octokit, ref, 'sha', null)).toBe(8)
  })
})
