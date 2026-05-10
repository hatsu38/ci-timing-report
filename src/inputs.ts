import * as core from '@actions/core'
import * as github from '@actions/github'
import { COMMENT_MODES, type CommentMode } from './comment-poster'
import type { Language } from './types'

export interface ActionInputs {
  token: string
  repository: string
  headSha: string
  workflows: string[]
  language: Language
  outputPath: string | null
  commentMode: CommentMode
  prNumber: number | null
}

export function readInputs(): ActionInputs {
  const token = core.getInput('github-token', { required: true })
  const repository = core.getInput('repository', { required: true })
  const headSha = resolveHeadSha(core.getInput('head-sha'))
  const workflowsRaw = core.getInput('workflows', { required: true })
  const languageRaw = core.getInput('language') || 'en'
  const outputPath = core.getInput('output-path') || ''
  const commentModeRaw = (core.getInput('comment-mode') || 'sticky').toLowerCase()
  const prNumberRaw = core.getInput('pr-number') || ''

  const workflows = workflowsRaw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)

  if (workflows.length === 0) {
    throw new Error('`workflows` input must contain at least one workflow name.')
  }

  const language: Language = languageRaw === 'ja' ? 'ja' : 'en'
  if (languageRaw !== 'en' && languageRaw !== 'ja') {
    core.warning(`Unsupported language "${languageRaw}", falling back to "en".`)
  }

  const commentMode: CommentMode = (COMMENT_MODES as readonly string[]).includes(commentModeRaw)
    ? (commentModeRaw as CommentMode)
    : 'sticky'
  if (commentMode !== commentModeRaw) {
    core.warning(`Unsupported comment-mode "${commentModeRaw}", falling back to "sticky".`)
  }

  let prNumber: number | null = null
  if (prNumberRaw) {
    const parsed = Number.parseInt(prNumberRaw, 10)
    if (!Number.isInteger(parsed) || parsed <= 0) {
      throw new Error(`\`pr-number\` must be a positive integer, got "${prNumberRaw}".`)
    }
    prNumber = parsed
  }

  return {
    token,
    repository,
    headSha,
    workflows,
    language,
    outputPath: outputPath || null,
    commentMode,
    prNumber,
  }
}

function resolveHeadSha(explicit: string): string {
  if (explicit) return explicit

  const payload = github.context.payload as {
    workflow_run?: { head_sha?: string }
    pull_request?: { head?: { sha?: string } }
    after?: string
  }
  const sha =
    payload.workflow_run?.head_sha ||
    payload.pull_request?.head?.sha ||
    payload.after ||
    github.context.sha

  if (!sha) {
    throw new Error(
      '`head-sha` input was not provided and could not be resolved from the event payload.',
    )
  }
  return sha
}
