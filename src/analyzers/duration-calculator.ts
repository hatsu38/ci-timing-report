import type { Language } from '../types'
import { translate } from '../i18n'

export function diffSeconds(start: string | null | undefined, end: string | null | undefined): number {
  if (!start || !end) return 0
  const startMs = Date.parse(start)
  const endMs = Date.parse(end)
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return 0
  const seconds = Math.round((endMs - startMs) / 1000)
  return seconds < 0 ? 0 : seconds
}

export function toEpochSeconds(ts: string | null | undefined): number | null {
  if (!ts) return null
  const ms = Date.parse(ts)
  if (Number.isNaN(ms)) return null
  return Math.floor(ms / 1000)
}

export function formatDuration(totalSeconds: number, language: Language): string {
  const safe = totalSeconds < 0 ? 0 : Math.floor(totalSeconds)
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const seconds = safe % 60

  if (hours > 0) {
    return translate(language, 'duration_hms', { hours, minutes, seconds })
  }
  if (minutes > 0) {
    return translate(language, 'duration_ms', { minutes, seconds })
  }
  return translate(language, 'duration_s', { seconds })
}
