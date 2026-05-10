import * as core from '@actions/core'
import type { Language } from './types'

export interface ActionInputs {
  token: string
  repository: string
  headSha: string
  workflows: string[]
  language: Language
  outputPath: string | null
}

export function readInputs(): ActionInputs {
  const token = core.getInput('github-token', { required: true })
  const repository = core.getInput('repository', { required: true })
  const headSha = core.getInput('head-sha', { required: true })
  const workflowsRaw = core.getInput('workflows', { required: true })
  const languageRaw = core.getInput('language') || 'en'
  const outputPath = core.getInput('output-path') || ''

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

  return {
    token,
    repository,
    headSha,
    workflows,
    language,
    outputPath: outputPath || null,
  }
}
