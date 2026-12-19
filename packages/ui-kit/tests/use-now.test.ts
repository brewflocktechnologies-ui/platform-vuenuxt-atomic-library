import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { useNow } from '../src/composables/useNow'

const setHidden = (hidden: boolean) => {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden })
  document.dispatchEvent(new Event('visibilitychange'))
}

describe('useNow in the browser', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
  })
  afterEach(() => {
    setHidden(false)
    vi.useRealTimers()
  })

  it('ticks while a component uses it and stops after the last one is gone', () => {
    const scope = effectScope()
    const now = scope.run(() => useNow(1000))!
    const first = now.value
    vi.advanceTimersByTime(3000)
    expect(now.value).toBeGreaterThanOrEqual(first + 3000)
    scope.stop()
    const stopped = now.value
    vi.advanceTimersByTime(5000)
    expect(now.value).toBe(stopped)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('shares one timer between consumers and uses the shortest interval', () => {
    const a = effectScope()
    const b = effectScope()
    a.run(() => useNow(15_000))
    b.run(() => useNow(1000))
    expect(vi.getTimerCount()).toBe(1)
    b.stop()
    expect(vi.getTimerCount()).toBe(1)
    a.stop()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('stops while the tab is hidden and catches up when it is shown', () => {
    const scope = effectScope()
    const now = scope.run(() => useNow(1000))!
    setHidden(true)
    expect(vi.getTimerCount()).toBe(0)
    const before = now.value
    vi.setSystemTime(Date.now() + 60_000)
    setHidden(false)
    expect(now.value).toBeGreaterThanOrEqual(before + 60_000)
    expect(vi.getTimerCount()).toBe(1)
    scope.stop()
  })

  it('is read only', () => {
    const scope = effectScope()
    const now = scope.run(() => useNow())!
    expect(() => {
      ;(now as { value: number }).value = 1
    }).not.toThrow()
    expect(now.value).not.toBe(1)
    scope.stop()
  })
})
