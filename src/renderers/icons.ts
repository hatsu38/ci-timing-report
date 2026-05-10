import type { Conclusion } from '../types'

export function conclusionIcon(conclusion: Conclusion): string {
  switch (conclusion) {
    case 'success':
      return ':white_check_mark:'
    case 'failure':
      return ':x:'
    case 'cancelled':
      return ':no_entry_sign:'
    case 'skipped':
      return ':next_track_button:'
    case 'timed_out':
      return ':alarm_clock:'
    case 'action_required':
      return ':warning:'
    case 'neutral':
      return ':white_circle:'
    case 'startup_failure':
      return ':rotating_light:'
    case 'stale':
      return ':hourglass:'
    case null:
    case undefined:
      return ':grey_question:'
    default:
      return String(conclusion)
  }
}
