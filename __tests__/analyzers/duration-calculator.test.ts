import {
  diffSeconds,
  formatDuration,
  toEpochSeconds,
} from '../../src/analyzers/duration-calculator'

describe('diffSeconds', () => {
  it('returns rounded second difference', () => {
    expect(diffSeconds('2026-05-10T12:00:00Z', '2026-05-10T12:00:30Z')).toBe(30)
  })

  it('returns 0 for equal timestamps', () => {
    expect(diffSeconds('2026-05-10T12:00:00Z', '2026-05-10T12:00:00Z')).toBe(0)
  })

  it('clamps negative differences to 0', () => {
    expect(diffSeconds('2026-05-10T12:00:30Z', '2026-05-10T12:00:00Z')).toBe(0)
  })

  it('returns 0 when either timestamp is missing', () => {
    expect(diffSeconds(null, '2026-05-10T12:00:00Z')).toBe(0)
    expect(diffSeconds('2026-05-10T12:00:00Z', null)).toBe(0)
    expect(diffSeconds(undefined, undefined)).toBe(0)
  })

  it('returns 0 for unparseable input', () => {
    expect(diffSeconds('not a date', '2026-05-10T12:00:00Z')).toBe(0)
  })
})

describe('toEpochSeconds', () => {
  it('returns null for empty input', () => {
    expect(toEpochSeconds(null)).toBeNull()
    expect(toEpochSeconds(undefined)).toBeNull()
    expect(toEpochSeconds('')).toBeNull()
  })

  it('returns null for invalid input', () => {
    expect(toEpochSeconds('garbage')).toBeNull()
  })

  it('returns floored unix seconds', () => {
    expect(toEpochSeconds('2026-05-10T12:00:00Z')).toBe(Math.floor(Date.UTC(2026, 4, 10, 12) / 1000))
  })
})

describe('formatDuration', () => {
  it('renders seconds-only when under a minute (en)', () => {
    expect(formatDuration(45, 'en')).toBe('45s')
  })

  it('renders seconds-only when under a minute (ja)', () => {
    expect(formatDuration(45, 'ja')).toBe('45秒')
  })

  it('renders minutes and seconds (en)', () => {
    expect(formatDuration(125, 'en')).toBe('2m 5s')
  })

  it('renders minutes and seconds (ja)', () => {
    expect(formatDuration(125, 'ja')).toBe('2分5秒')
  })

  it('renders hours / minutes / seconds (en)', () => {
    expect(formatDuration(3725, 'en')).toBe('1h 2m 5s')
  })

  it('renders hours / minutes / seconds (ja)', () => {
    expect(formatDuration(3725, 'ja')).toBe('1時間2分5秒')
  })

  it('treats negative values as zero', () => {
    expect(formatDuration(-10, 'en')).toBe('0s')
  })

  it('floors fractional seconds', () => {
    expect(formatDuration(59.9, 'en')).toBe('59s')
  })
})
