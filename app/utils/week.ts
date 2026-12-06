export interface Week {
  start: string
  end: string
  days: string[]
}

// Calendar dates are local YYYY-MM-DD. Parsing them as UTC would shift the day
// in timezones behind UTC, so the parts are read straight into a local Date.
function parseISODate(iso: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) {
    throw new Error(`Invalid date: ${iso}`)
  }
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    throw new Error(`Invalid date: ${iso}`)
  }
  return date
}

export function formatISODate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function localISODate(now = new Date()): string {
  return formatISODate(now)
}

export function addDays(iso: string, days: number): string {
  const date = parseISODate(iso)
  date.setDate(date.getDate() + days)
  return formatISODate(date)
}

// Monday through Sunday of the week that contains `iso`.
export function weekContaining(iso: string): Week {
  const weekday = parseISODate(iso).getDay()
  const mondayOffset = weekday === 0 ? -6 : 1 - weekday
  const start = addDays(iso, mondayOffset)
  const days = Array.from({ length: 7 }, (_, index) => addDays(start, index))
  return { start, end: days[6] ?? start, days }
}

export function formatDay(iso: string, locale: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(locale, options).format(parseISODate(iso))
}

export function formatWeekRange(start: string, end: string, locale: string): string {
  const startDate = parseISODate(start)
  const endDate = parseISODate(end)
  const sameYear = startDate.getFullYear() === endDate.getFullYear()
  const left = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: sameYear ? undefined : 'numeric',
  }).format(startDate)
  const right = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(endDate)
  return `${left} – ${right}`
}
