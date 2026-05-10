import * as core from '@actions/core'
import type { Octokit, RepoRef } from './github-client'

export type CommentMode = 'off' | 'sticky' | 'append'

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

  // Always embed the marker so future sticky runs can find this comment.
  // Putting it on the first line keeps it out of the rendered preview.
  const wrapped = body.startsWith(marker) ? body : `${marker}\n${body}`

  if (mode === 'append') {
    const { data } = await octokit.rest.issues.createComment({
      owner: ref.owner,
      repo: ref.repo,
      issue_number: prNumber,
      body: wrapped,
    })
    core.info(`Created PR comment #${data.id} on PR #${prNumber} (append mode).`)
    return { action: 'created', commentId: data.id, url: data.html_url }
  }

  // sticky: find an existing marker-tagged comment; update it if present,
  // otherwise create a new one.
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

  const { data } = await octokit.rest.issues.createComment({
    owner: ref.owner,
    repo: ref.repo,
    issue_number: prNumber,
    body: wrapped,
  })
  core.info(`Created sticky PR comment #${data.id} on PR #${prNumber}.`)
  return { action: 'created', commentId: data.id, url: data.html_url }
}

async function findStickyComment(
  octokit: Octokit,
  ref: RepoRef,
  prNumber: number,
  marker: string,
): Promise<{ id: number } | null> {
  const comments = await octokit.paginate(octokit.rest.issues.listComments, {
    owner: ref.owner,
    repo: ref.repo,
    issue_number: prNumber,
    per_page: 100,
  })
  const hit = comments.find(
    (c): c is typeof c & { body: string } =>
      typeof c.body === 'string' && c.body.includes(marker),
  )
  return hit ? { id: hit.id } : null
}
