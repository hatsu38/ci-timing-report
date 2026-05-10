import * as core from '@actions/core'
import { listIssueComments, type Octokit, type RepoRef } from './github-client'

export const COMMENT_MODES = ['off', 'sticky', 'append'] as const
export type CommentMode = (typeof COMMENT_MODES)[number]

export const DEFAULT_COMMENT_MARKER = '<!-- ci-timing-report -->'

export interface PostCommentParams {
  octokit: Octokit
  ref: RepoRef
  prNumber: number
  body: string
  mode: CommentMode
  marker: string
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
  marker,
}: PostCommentParams): Promise<PostCommentResult> {
  if (mode === 'off') {
    return { action: 'skipped', commentId: null, url: null }
  }

  // Marker stays on the first line so it does not show up in the rendered
  // preview that GitHub generates from a comment's leading text.
  const wrapped = body.startsWith(marker) ? body : `${marker}\n${body}`

  if (mode === 'sticky') {
    const existing = await findStickyComment(octokit, ref, prNumber, marker)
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
  marker: string,
): Promise<{ id: number } | null> {
  const comments = await listIssueComments(octokit, ref, prNumber)
  const hit = comments.find((c) => c.body?.includes(marker))
  return hit ? { id: hit.id } : null
}
