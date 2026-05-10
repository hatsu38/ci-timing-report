import { DEFAULT_COMMENT_MARKER, postComment } from '../src/comment-poster'
import type { Octokit, RepoRef } from '../src/github-client'

const ref: RepoRef = { owner: 'hatsu38', repo: 'ci-timing-report' }

interface FakeComment {
  id: number
  body?: string
  html_url?: string
}

function makeOctokit(comments: FakeComment[]) {
  const createComment = jest.fn(async ({ body }: { body: string }) => ({
    data: { id: 999, body, html_url: 'https://example.test/c/999' },
  }))
  const updateComment = jest.fn(
    async ({ comment_id, body }: { comment_id: number; body: string }) => ({
      data: { id: comment_id, body, html_url: `https://example.test/c/${comment_id}` },
    }),
  )
  const listComments = jest.fn()
  const paginate = jest.fn(async () => comments)

  const octokit = {
    rest: {
      issues: {
        createComment,
        updateComment,
        listComments,
      },
    },
    paginate,
  } as unknown as Octokit

  return { octokit, createComment, updateComment, paginate }
}

describe('postComment', () => {
  it('does nothing when mode is off', async () => {
    const { octokit, createComment, updateComment } = makeOctokit([])
    const result = await postComment({
      octokit,
      ref,
      prNumber: 1,
      body: 'hello',
      mode: 'off',
      marker: DEFAULT_COMMENT_MARKER,
    })
    expect(result).toEqual({ action: 'skipped', commentId: null, url: null })
    expect(createComment).not.toHaveBeenCalled()
    expect(updateComment).not.toHaveBeenCalled()
  })

  it('always creates a new comment in append mode, even if a sticky exists', async () => {
    const existing: FakeComment = { id: 42, body: `${DEFAULT_COMMENT_MARKER}\nold body` }
    const { octokit, createComment, updateComment } = makeOctokit([existing])
    const result = await postComment({
      octokit,
      ref,
      prNumber: 7,
      body: 'fresh body',
      mode: 'append',
      marker: DEFAULT_COMMENT_MARKER,
    })
    expect(result.action).toBe('created')
    expect(createComment).toHaveBeenCalledTimes(1)
    expect(updateComment).not.toHaveBeenCalled()
    const args = createComment.mock.calls[0][0] as { body: string }
    expect(args.body.startsWith(DEFAULT_COMMENT_MARKER)).toBe(true)
    expect(args.body).toContain('fresh body')
  })

  it('creates a new sticky comment when none exists', async () => {
    const { octokit, createComment, updateComment } = makeOctokit([])
    const result = await postComment({
      octokit,
      ref,
      prNumber: 7,
      body: 'first run',
      mode: 'sticky',
      marker: DEFAULT_COMMENT_MARKER,
    })
    expect(result.action).toBe('created')
    expect(createComment).toHaveBeenCalledTimes(1)
    expect(updateComment).not.toHaveBeenCalled()
  })

  it('updates the existing sticky comment identified by the marker', async () => {
    const existing: FakeComment = { id: 42, body: `${DEFAULT_COMMENT_MARKER}\nold body` }
    const unrelated: FakeComment = { id: 43, body: 'unrelated comment' }
    const { octokit, createComment, updateComment } = makeOctokit([unrelated, existing])
    const result = await postComment({
      octokit,
      ref,
      prNumber: 7,
      body: 'updated body',
      mode: 'sticky',
      marker: DEFAULT_COMMENT_MARKER,
    })
    expect(result.action).toBe('updated')
    expect(result.commentId).toBe(42)
    expect(updateComment).toHaveBeenCalledTimes(1)
    expect(createComment).not.toHaveBeenCalled()
    const args = updateComment.mock.calls[0][0] as { body: string }
    expect(args.body).toContain('updated body')
    expect(args.body.startsWith(DEFAULT_COMMENT_MARKER)).toBe(true)
  })

  it('honors a custom marker so multiple sticky scopes can coexist', async () => {
    const otherSticky: FakeComment = {
      id: 100,
      body: '<!-- ci-timing-report -->\ndefault scope',
    }
    const { octokit, createComment, updateComment } = makeOctokit([otherSticky])
    const result = await postComment({
      octokit,
      ref,
      prNumber: 7,
      body: 'isolated body',
      mode: 'sticky',
      marker: '<!-- ci-timing-report:e2e -->',
    })
    expect(result.action).toBe('created')
    expect(createComment).toHaveBeenCalledTimes(1)
    expect(updateComment).not.toHaveBeenCalled()
  })

  it('does not duplicate the marker when the body already starts with it', async () => {
    const { octokit, createComment } = makeOctokit([])
    await postComment({
      octokit,
      ref,
      prNumber: 7,
      body: `${DEFAULT_COMMENT_MARKER}\npre-marked body`,
      mode: 'sticky',
      marker: DEFAULT_COMMENT_MARKER,
    })
    const args = createComment.mock.calls[0][0] as { body: string }
    const occurrences = args.body.split(DEFAULT_COMMENT_MARKER).length - 1
    expect(occurrences).toBe(1)
  })
})
