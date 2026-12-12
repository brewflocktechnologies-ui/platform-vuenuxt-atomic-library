import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import UApp from '@nuxt/ui/components/App.vue'
import { platformUiOptionsKey } from '../../options'
import { formatRelative } from './format'
import { PTimestamp } from './index'

const NOW = Date.parse('2026-12-14T10:00:00Z')
const ago = (seconds: number) => new Date(NOW - seconds * 1000)

const render = (props: Record<string, unknown>) =>
  mount(
    {
      components: { UApp, PTimestamp },
      setup: () => ({ props }),
      template: '<UApp><PTimestamp v-bind="props" /></UApp>',
    },
    {
      global: {
        provide: {
          [platformUiOptionsKey as symbol]: { locale: 'en-GB', timeZone: 'UTC', messages: {} },
        },
      },
    },
  )

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
})
afterEach(() => vi.useRealTimers())

describe('relative time', () => {
  const rel = (s: number) => formatRelative(ago(s), NOW, 'en-GB')

  it('reads naturally across the ranges', () => {
    expect(rel(3)).toBe('now')
    expect(rel(30)).toBe('30 seconds ago')
    expect(rel(5 * 60)).toBe('5 minutes ago')
    expect(rel(3 * 3600)).toBe('3 hours ago')
    expect(rel(86400)).toBe('yesterday')
    expect(rel(3 * 86400)).toBe('3 days ago')
    expect(rel(14 * 86400)).toBe('2 weeks ago')
    expect(rel(100 * 86400)).toBe('3 months ago')
    expect(rel(800 * 86400)).toBe('2 years ago')
  })

  it('handles the future', () => {
    expect(rel(-2 * 3600)).toBe('in 2 hours')
    expect(rel(-86400)).toBe('tomorrow')
  })

  it('follows the locale', () => {
    expect(formatRelative(ago(5 * 60), NOW, 'de-DE')).toBe('vor 5 Minuten')
  })
})

describe('PTimestamp', () => {
  it('renders a <time> with an ISO datetime, the relative text and the exact time for screen readers', () => {
    const w = render({ value: ago(5 * 60) })
    const time = w.get('time')
    expect(time.attributes('datetime')).toBe('2026-12-14T09:55:00.000Z')
    expect(time.text()).toContain('5 minutes ago')
    expect(time.get('.sr-only').text()).toBe('(14 Dec 2026, 09:55)')
  })

  it('shows absolute formats in the agent time zone, without a tooltip', () => {
    expect(
      render({ value: ago(5 * 60), format: 'time' })
        .get('time')
        .text(),
    ).toBe('09:55')
    expect(
      render({ value: ago(5 * 60), format: 'date' })
        .get('time')
        .text(),
    ).toBe('14 Dec 2026')
    expect(
      render({ value: ago(5 * 60), format: 'datetime' })
        .get('time')
        .text(),
    ).toBe('14 Dec 2026, 09:55')
  })

  it('accepts a string and epoch milliseconds', () => {
    expect(render({ value: '2026-12-14T09:55:00Z', format: 'time' }).get('time').text()).toBe(
      '09:55',
    )
    expect(
      render({ value: NOW - 300_000, format: 'time' })
        .get('time')
        .text(),
    ).toBe('09:55')
  })

  it('moves on as time passes', async () => {
    const w = render({ value: ago(5 * 60) })
    expect(w.text()).toContain('5 minutes ago')
    await vi.advanceTimersByTimeAsync(10 * 60 * 1000)
    expect(w.text()).toContain('15 minutes ago')
  })

  it('shows a dash instead of failing on a missing or invalid date', () => {
    expect(render({ value: null }).text()).toBe('–')
    expect(render({ value: 'not a date' }).text()).toBe('–')
    expect(render({ value: undefined }).find('time').exists()).toBe(false)
  })
})
