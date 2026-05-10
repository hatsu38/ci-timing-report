import * as core from '@actions/core'
import { COMMENT_MODES, DEFAULT_COMMENT_MARKER, type CommentMode } from './comment-poster'
import type { Language } from './types'

export interface ActionInputs {
  token: string
  repository: string
  headSha: string
  workflows: string[]
  language: Language
  outputPath: string | null
  commentMode: CommentMode
  commentMarker: string
  prNumber: number | null
}

export function readInputs(): ActionInputs {
  const token = core.getInput('github-token', { required: true })
  const repository = core.getInput('repository', { required: true })
  const headSha = core.getInput('head-sha', { required: true })
  const workflowsRaw = core.getInput('workflows', { required: true })
  const languageRaw = core.getInput('language') || 'en'
  const outputPath = core.getInput('output-path') || ''
  const commentModeRaw = (core.getInput('comment-mode') || 'sticky').toLowerCase()
  const commentMarker = core.getInput('comment-marker') || DEFAULT_COMMENT_MARKER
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
    commentMarker,
    prNumber,
  }
}
