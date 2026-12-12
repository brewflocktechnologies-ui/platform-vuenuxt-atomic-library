import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ASSERTIVE_INTERVAL_MS, announce, resetAnnouncer } from './useAnnouncer'

const text = (kind: 'polite' | 'assertive') =>
  document.querySelector(`[data-platform-announcer="${kind}"]`)?.textContent ?? ''

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-14T10:00:00Z'))
  resetAnnouncer()
})
afterEach(() => {
  resetAnnouncer()
  vi.useRealTimers()
})

describe('announcer live regions', () => {
  it('creates a polite status region and an assertive alert region on demand', () => {
    announce('New message', 'polite')
    announce('Connection lost', 'assertive')
    const polite = document.querySelector('[data-platform-announcer="polite"]')
    const assertive = document.querySelector('[data-platform-announcer="assertive"]')
    expect(polite?.getAttribute('aria-live')).toBe('polite')
    expect(polite?.getAttribute('role')).toBe('status')
    expect(assertive?.getAttribute('aria-live')).toBe('assertive')
    expect(assertive?.getAttribute('role')).toBe('alert')
  })

  it('reads a polite message and reads a repeat again', async () => {
    announce('New message')
    await vi.advanceTimersByTimeAsync(50)
    expect(text('polite')).toBe('New message')
    announce('New message')
    expect(text('polite')).toBe('') // cleared first, so it is read again
    await vi.advanceTimersByTimeAsync(50)
    expect(text('polite')).toBe('New message')
  })

  it('ignores an empty message', () => {
    announce('')
    expect(document.querySelector('[data-platform-announcer]')).toBeNull()
  })
})

describe('assertive rate limit: at most one per 5 seconds', () => {
  it('reads the first at once', async () => {
    announce('Handoff from AI', 'assertive')
    await vi.advanceTimersByTimeAsync(50)
    expect(text('assertive')).toBe('Handoff from AI')
  })

  it('holds a second one that arrives within 5 seconds and reads it when the window ends', async () => {
    announce('First', 'assertive')
    await vi.advanceTimersByTimeAsync(1000)
    announce('Second', 'assertive')
    await vi.advanceTimersByTimeAsync(50)
    expect(text('assertive')).toBe('First')
    await vi.advanceTimersByTimeAsync(ASSERTIVE_INTERVAL_MS)
    expect(text('assertive')).toBe('Second')
  })

  it('keeps only the latest of several held messages', async () => {
    announce('First', 'assertive')
    await vi.advanceTimersByTimeAsync(500)
    announce('Second', 'assertive')
    announce('Third', 'assertive')
    announce('Fourth', 'assertive')
    await vi.advanceTimersByTimeAsync(ASSERTIVE_INTERVAL_MS)
    expect(text('assertive')).toBe('Fourth')
  })

  it('allows another one after the window', async () => {
    announce('First', 'assertive')
    await vi.advanceTimersByTimeAsync(ASSERTIVE_INTERVAL_MS + 100)
    announce('Later', 'assertive')
    await vi.advanceTimersByTimeAsync(50)
    expect(text('assertive')).toBe('Later')
  })

  it('does not slow down polite messages', async () => {
    announce('One', 'assertive')
    announce('Quiet', 'polite')
    await vi.advanceTimersByTimeAsync(50)
    expect(text('polite')).toBe('Quiet')
  })
})
