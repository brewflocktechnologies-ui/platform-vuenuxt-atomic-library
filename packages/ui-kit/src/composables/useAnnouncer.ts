/**
 * Screen reader announcements for the whole app, through two live regions that live in <body>:
 *  - polite: new messages, status changes. Read when the user is idle.
 *  - assertive: handoffs and lost connection. Interrupts. At most one every 5 seconds; a later one that
 *    arrives sooner is held and read when the window ends (only the latest is kept).
 * Components call `announce()`. They never add their own aria-live, so nothing is read twice.
 */
export type Politeness = 'polite' | 'assertive'

export const ASSERTIVE_INTERVAL_MS = 5000

interface Region {
  el: HTMLElement
  last: string
}

const regions: Partial<Record<Politeness, Region>> = {}
let lastAssertiveAt = -Infinity
let pendingAssertive: string | undefined
let pendingTimer: ReturnType<typeof setTimeout> | undefined

function region(politeness: Politeness): Region | undefined {
  if (typeof document === 'undefined') return undefined
  let r = regions[politeness]
  if (r && document.body.contains(r.el)) return r
  const el = document.createElement('div')
  el.setAttribute('data-platform-announcer', politeness)
  el.setAttribute('aria-live', politeness)
  el.setAttribute('aria-atomic', 'true')
  el.setAttribute('role', politeness === 'assertive' ? 'alert' : 'status')
  // Visually hidden, but still read.
  Object.assign(el.style, {
    position: 'absolute',
    width: '1px',
    height: '1px',
    margin: '-1px',
    padding: '0',
    overflow: 'hidden',
    clip: 'rect(0, 0, 0, 0)',
    whiteSpace: 'nowrap',
    border: '0',
  })
  document.body.appendChild(el)
  r = { el, last: '' }
  regions[politeness] = r
  return r
}

function write(politeness: Politeness, text: string) {
  const r = region(politeness)
  if (!r) return
  // Clearing first makes a repeated message read again.
  r.el.textContent = ''
  setTimeout(() => {
    r.el.textContent = text
    r.last = text
  }, 30)
}

function now() {
  return Date.now()
}

export function announce(text: string, politeness: Politeness = 'polite'): void {
  if (!text) return
  if (politeness === 'polite') {
    write('polite', text)
    return
  }
  const wait = lastAssertiveAt + ASSERTIVE_INTERVAL_MS - now()
  if (wait <= 0) {
    lastAssertiveAt = now()
    write('assertive', text)
    return
  }
  // Too soon: keep only the latest and read it when the window ends.
  pendingAssertive = text
  if (!pendingTimer) {
    pendingTimer = setTimeout(() => {
      pendingTimer = undefined
      const next = pendingAssertive
      pendingAssertive = undefined
      if (next) {
        lastAssertiveAt = now()
        write('assertive', next)
      }
    }, wait)
  }
}

/** Test helper: forget all state and remove the live regions. */
export function resetAnnouncer(): void {
  if (pendingTimer) clearTimeout(pendingTimer)
  pendingTimer = undefined
  pendingAssertive = undefined
  lastAssertiveAt = -Infinity
  for (const r of Object.values(regions)) r?.el.remove()
  delete regions.polite
  delete regions.assertive
}

/**
 * Creates both live regions now. Screen readers are most reliable when a live region is already in the page
 * before its text changes, so the app shell calls this once at start-up.
 */
export function mountAnnouncer(): void {
  region('polite')
  region('assertive')
}

export function useAnnouncer() {
  return { announce }
}
