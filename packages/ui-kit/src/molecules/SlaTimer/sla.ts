export type SlaState = 'ok' | 'warning' | 'breached'

/** ok until `warnBeforeMs` before the deadline, warning until the deadline, then breached. */
export function slaState(remainingMs: number, warnBeforeMs: number): SlaState {
  if (remainingMs < 0) return 'breached'
  return remainingMs <= warnBeforeMs ? 'warning' : 'ok'
}

/** 4:05, 59:59, 1h 05m, 2d 3h. Always the same width for the same unit, so the badge does not jump. */
export function formatDuration(ms: number): string {
  const total = Math.floor(ms / 1000)
  const s = total % 60
  const m = Math.floor(total / 60) % 60
  const h = Math.floor(total / 3600) % 24
  const d = Math.floor(total / 86400)
  const pad = (n: number) => String(n).padStart(2, '0')
  if (d > 0) return `${d}d ${h}h`
  if (h > 0) return `${h}h ${pad(m)}m`
  return `${m}:${pad(s)}`
}
