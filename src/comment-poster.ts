import * as core from '@actions/core'
import { listIssueComments, type Octokit, type RepoRef } from './github-client'

export const COMMENT_MODES = ['off', 'sticky', 'append'] as const
export type CommentMode = (typeof COMMENT_MODES)[number]

// Hidden HTML comment used to recognise our own sticky comment on later runs.
// Lives on the first line of the body so GitHub's preview never surfaces it.
export const STICKY_MARKER = '<!-- ci-timing-report -->'

export interface PostCommentParams {
  octokit: Octokit
  ref: RepoRef
  prNumber: number
  body: string
  mode: CommentMode
}

export interface PostCommentResult {
  action: 'created' | 'updated' | 'skipped'
  commentId: number | null
  url: string | null
}

export async function postComment({
  octokit,
  ref,
  prNumber,
  body,
  mode,
}: PostCommentParams): Promise<PostCommentResult> {
  if (mode === 'off') {
    return { action: 'skipped', commentId: null, url: null }
  }

  const wrapped = body.startsWith(STICKY_MARKER) ? body : `${STICKY_MARKER}\n${body}`

  if (mode === 'sticky') {
    const existing = await findStickyComment(octokit, ref, prNumber)
    if (existing) {
      const { data } = await octokit.rest.issues.updateComment({
        owner: ref.owner,
        repo: ref.repo,
        comment_id: existing.id,
        body: wrapped,
      })
      core.info(`Updated sticky PR comment #${data.id} on PR #${prNumber}.`)
      return { action: 'updated', commentId: data.id, url: data.html_url }
    }
  }

  const { data } = await octokit.rest.issues.createComment({
    owner: ref.owner,
    repo: ref.repo,
    issue_number: prNumber,
    body: wrapped,
  })
  core.info(`Created PR comment #${data.id} on PR #${prNumber} (${mode} mode).`)
  return { action: 'created', commentId: data.id, url: data.html_url }
}

async function findStickyComment(
  octokit: Octokit,
  ref: RepoRef,
  prNumber: number,
): Promise<{ id: number } | null> {
  const comments = await listIssueComments(octokit, ref, prNumber)
  const hit = comments.find((c) => c.body?.includes(STICKY_MARKER))
  return hit ? { id: hit.id } : null
}
