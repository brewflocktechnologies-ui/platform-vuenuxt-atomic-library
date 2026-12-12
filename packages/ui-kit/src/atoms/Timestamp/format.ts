export type TimestampFormat = 'relative' | 'time' | 'date' | 'datetime'

/** Largest unit first. `limit` is how many of the unit are shown before the next unit takes over. */
const STEPS: Array<{ unit: Intl.RelativeTimeFormatUnit; seconds: number; limit: number }> = [
  { unit: 'second', seconds: 1, limit: 60 },
  { unit: 'minute', seconds: 60, limit: 60 },
  { unit: 'hour', seconds: 3600, limit: 24 },
  { unit: 'day', seconds: 86400, limit: 7 },
  { unit: 'week', seconds: 604800, limit: 5 },
  { unit: 'month', seconds: 2629800, limit: 12 },
  { unit: 'year', seconds: 31557600, limit: Infinity },
]

/** "now", "5 minutes ago", "yesterday", "in 2 hours", in the given locale. */
export function formatRelative(date: Date, now: number, locale: string): string {
  const diff = Math.round((date.getTime() - now) / 1000)
  const abs = Math.abs(diff)
  // Under ten seconds is "now": a second-by-second count would be noise.
  if (abs < 10) return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(0, 'second')
  for (const step of STEPS) {
    const value = Math.floor(abs / step.seconds)
    if (value < step.limit || step.limit === Infinity) {
      // Dates one day apart read better as "yesterday" and "tomorrow" (numeric: auto).
      return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(
        Math.sign(diff) * value,
        step.unit,
      )
    }
  }
  return ''
}

export function formatAbsolute(
  date: Date,
  format: Exclude<TimestampFormat, 'relative'> | 'full',
  locale: string,
  timeZone: string,
): string {
  const options: Intl.DateTimeFormatOptions =
    format === 'time'
      ? { timeStyle: 'short' }
      : format === 'date'
        ? { dateStyle: 'medium' }
        : { dateStyle: 'medium', timeStyle: 'short' }
  return new Intl.DateTimeFormat(locale, { ...options, timeZone }).format(date)
}

/** A Date from a Date, an ISO string or epoch milliseconds, or undefined when it is not a valid date. */
export function toDate(value: Date | string | number | null | undefined): Date | undefined {
  if (value === null || value === undefined || value === '') return undefined
  const d = value instanceof Date ? value : new Date(value)
  return Number.isNaN(d.getTime()) ? undefined : d
}
