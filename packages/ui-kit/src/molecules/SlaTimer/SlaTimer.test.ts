import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { resetAnnouncer } from '../../composables/useAnnouncer'
import { formatDuration, slaState } from './sla'
import { PSlaTimer } from './index'

const NOW = Date.parse('2026-12-14T10:00:00Z')
const text = (kind: 'polite' | 'assertive') =>
  document.querySelector(`[data-platform-announcer="${kind}"]`)?.textContent ?? ''

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
  resetAnnouncer()
})
afterEach(() => {
  resetAnnouncer()
  vi.useRealTimers()
})

describe('sla helpers', () => {
  it('derives the state from the time left', () => {
    expect(slaState(10 * 60_000, 5 * 60_000)).toBe('ok')
    expect(slaState(5 * 60_000, 5 * 60_000)).toBe('warning')
    expect(slaState(1000, 5 * 60_000)).toBe('warning')
    expect(slaState(-1, 5 * 60_000)).toBe('breached')
  })

  it('formats durations compactly', () => {
    expect(formatDuration(245_000)).toBe('4:05')
    expect(formatDuration(59 * 60_000 + 59_000)).toBe('59:59')
    expect(formatDuration(65 * 60_000)).toBe('1h 05m')
    expect(formatDuration(27 * 3600_000)).toBe('1d 3h')
  })
})

describe('PSlaTimer', () => {
  it('is a timer that does not announce every tick', () => {
    const w = mount(PSlaTimer, { props: { dueAt: NOW + 20 * 60_000 } })
    expect(w.attributes('role')).toBe('timer')
    expect(w.attributes('aria-live')).toBe('off')
    expect(w.text()).toContain('20:00 left')
    expect(w.attributes('data-sla')).toBe('ok')
  })

  it('counts down and moves through ok, warning and breached', async () => {
    const w = mount(PSlaTimer, { props: { dueAt: NOW + 6 * 60_000, warnBeforeMs: 5 * 60_000 } })
    expect(w.attributes('data-sla')).toBe('ok')
    await vi.advanceTimersByTimeAsync(61_000)
    expect(w.attributes('data-sla')).toBe('warning')
    expect(w.text()).toContain('4:59 left')
    await vi.advanceTimersByTimeAsync(5 * 60_000)
    expect(w.attributes('data-sla')).toBe('breached')
    expect(w.text()).toContain('overdue')
  })

  it('uses the sla colours: success, warning, error', async () => {
    expect(mount(PSlaTimer, { props: { dueAt: NOW + 20 * 60_000 } }).html()).toContain(
      'text-success',
    )
    expect(mount(PSlaTimer, { props: { dueAt: NOW + 60_000 } }).html()).toContain('text-warning')
    expect(mount(PSlaTimer, { props: { dueAt: NOW - 60_000 } }).html()).toContain('text-error')
  })

  it('announces a change of state, politely for a warning and assertively for a breach', async () => {
    mount(PSlaTimer, { props: { dueAt: NOW + 5 * 60_000 + 2000, warnBeforeMs: 5 * 60_000 } })
    await vi.advanceTimersByTimeAsync(3000)
    expect(text('polite')).toBe('Reply due soon')
    await vi.advanceTimersByTimeAsync(5 * 60_000 + 1000)
    expect(text('assertive')).toBe('Reply is overdue')
  })

  it('does not announce when it starts in the ok state, or on every tick', async () => {
    mount(PSlaTimer, { props: { dueAt: NOW + 60 * 60_000 } })
    await vi.advanceTimersByTimeAsync(30_000)
    expect(document.querySelector('[data-platform-announcer]')).toBeNull()
  })

  it('emits change when the state changes', async () => {
    const w = mount(PSlaTimer, { props: { dueAt: NOW + 6 * 60_000, warnBeforeMs: 5 * 60_000 } })
    await vi.advanceTimersByTimeAsync(61_000)
    expect(w.emitted('change')?.map((e) => e[0])).toEqual(['ok', 'warning'])
  })
})
