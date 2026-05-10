import { conclusionIcon } from '../../src/renderers/icons'

describe('conclusionIcon', () => {
  it.each([
    ['success', ':white_check_mark:'],
    ['failure', ':x:'],
    ['cancelled', ':no_entry_sign:'],
    ['skipped', ':next_track_button:'],
    ['timed_out', ':alarm_clock:'],
    ['action_required', ':warning:'],
    ['neutral', ':white_circle:'],
    ['startup_failure', ':rotating_light:'],
    ['stale', ':hourglass:'],
  ] as const)('maps "%s" to "%s"', (input, expected) => {
    expect(conclusionIcon(input)).toBe(expected)
  })

  it('falls back to a question mark for null', () => {
    expect(conclusionIcon(null)).toBe(':grey_question:')
  })
})
