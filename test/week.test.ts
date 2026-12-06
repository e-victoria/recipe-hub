import { describe, expect, it } from 'vitest'
import { addDays, formatISODate, localISODate, weekContaining } from '../app/utils/week'

describe('weekContaining', () => {
  it('treats Sunday 2026-12-06 as the end of the week that starts 2026-11-30', () => {
    expect(weekContaining('2026-12-06')).toEqual({
      start: '2026-11-30',
      end: '2026-12-06',
      days: [
        '2026-11-30',
        '2026-12-01',
        '2026-12-02',
        '2026-12-03',
        '2026-12-04',
        '2026-12-05',
        '2026-12-06',
      ],
    })
  })

  it('starts the week on Monday 2026-12-07', () => {
    const week = weekContaining('2026-12-07')
    expect(week.start).toBe('2026-12-07')
    expect(week.end).toBe('2026-12-13')
    expect(week.days).toHaveLength(7)
    expect(week.days[0]).toBe('2026-12-07')
    expect(week.days[6]).toBe('2026-12-13')
  })

  it('keeps a Wednesday inside the Monday week', () => {
    expect(weekContaining('2026-12-09').start).toBe('2026-12-07')
  })

  it('crosses a year boundary without shifting the calendar day', () => {
    expect(weekContaining('2026-01-01')).toEqual({
      start: '2025-12-29',
      end: '2026-01-04',
      days: [
        '2025-12-29',
        '2025-12-30',
        '2025-12-31',
        '2026-01-01',
        '2026-01-02',
        '2026-01-03',
        '2026-01-04',
      ],
    })
  })
})

describe('addDays', () => {
  it('steps across month ends on the local calendar', () => {
    expect(addDays('2026-12-06', 1)).toBe('2026-12-07')
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31')
    expect(addDays('2026-11-30', 7)).toBe('2026-12-07')
  })
})

describe('localISODate', () => {
  it('formats a local date instead of the UTC day', () => {
    // 01:30 UTC is still the previous evening in a timezone behind UTC.
    const evening = new Date(2026, 11, 5, 20, 30, 0)
    expect(localISODate(evening)).toBe('2026-12-05')
    expect(formatISODate(new Date(2026, 0, 1))).toBe('2026-01-01')
  })
})
