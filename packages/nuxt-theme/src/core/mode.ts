import type { ThemeMode } from '../types.js'

/** One cookie from a `Cookie` header. Undefined when it is absent. */
export function readCookie(header: string | undefined | null, name: string): string | undefined {
  if (!header) return undefined
  for (const part of header.split(';')) {
    const i = part.indexOf('=')
    if (i < 0) continue
    if (part.slice(0, i).trim() !== name) continue
    const raw = part.slice(i + 1).trim()
    try {
      return decodeURIComponent(raw)
    } catch {
      return undefined
    }
  }
  return undefined
}

/**
 * The colour mode for a request. The reader's cookie wins (`light` or `dark`). `system`, a missing cookie or
 * a value we do not know fall back to the browser's `Sec-CH-Prefers-Color-Scheme` hint where it sends one, and
 * otherwise light.
 */
export function pickMode(cookie: string | undefined, hint: string | undefined | null): ThemeMode {
  if (cookie === 'light' || cookie === 'dark') return cookie
  if (hint === 'dark' || hint === 'light') return hint
  return 'light'
}
