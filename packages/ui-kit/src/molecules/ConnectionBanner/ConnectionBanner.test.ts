import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { resetAnnouncer } from '../../composables/useAnnouncer'
import { PConnectionBanner } from './index'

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

describe('PConnectionBanner', () => {
  it('shows nothing, and says nothing, while live', async () => {
    const w = mount(PConnectionBanner, { props: { state: 'live' } })
    expect(w.find('[data-connection]').exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(100)
    expect(document.querySelector('[data-platform-announcer]')).toBeNull()
  })

  it('shows reconnecting as a warning and announces it politely', async () => {
    const w = mount(PConnectionBanner, { props: { state: 'reconnecting' } })
    expect(w.get('[data-connection]').attributes('data-connection')).toBe('reconnecting')
    expect(w.html()).toContain('text-warning')
    await vi.advanceTimersByTimeAsync(50)
    expect(text('polite')).toContain('Reconnecting')
  })

  it('shows offline as an error and interrupts, because messages will not send', async () => {
    const w = mount(PConnectionBanner, { props: { state: 'offline' } })
    expect(w.html()).toContain('text-error')
    await vi.advanceTimersByTimeAsync(50)
    expect(text('assertive')).toContain('You are offline')
  })

  it('says "Back online" for a few seconds after a problem, then hides', async () => {
    const w = mount(PConnectionBanner, { props: { state: 'offline' } })
    await w.setProps({ state: 'live' })
    expect(w.text()).toContain('Back online')
    expect(w.html()).toContain('text-success')
    await vi.advanceTimersByTimeAsync(50)
    expect(text('polite')).toContain('Back online')
    await vi.advanceTimersByTimeAsync(3100)
    expect(w.find('[data-connection]').exists()).toBe(false)
  })

  it('the offline announcement respects the one-per-5-seconds limit', async () => {
    const w = mount(PConnectionBanner, { props: { state: 'offline' } })
    await vi.advanceTimersByTimeAsync(100)
    await w.setProps({ state: 'reconnecting' })
    await w.setProps({ state: 'offline' })
    await vi.advanceTimersByTimeAsync(100)
    expect(text('assertive')).toContain('You are offline')
  })
})
