import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { PPresenceIndicator } from './index'

describe('PPresenceIndicator', () => {
  it('names the status for screen readers when only the dot shows', () => {
    const w = mount(PPresenceIndicator, { props: { status: 'busy' } })
    expect(w.get('[role="img"]').attributes('aria-label')).toBe('Busy')
  })

  it('shows the status as text, and does not read it twice', () => {
    const w = mount(PPresenceIndicator, { props: { status: 'online', showLabel: true } })
    expect(w.text()).toBe('Online')
    expect(w.get('[aria-hidden="true"]').find('[role="img"]').exists()).toBe(true)
  })

  it('maps status to colour: online success, busy error, away warning, offline neutral', () => {
    const html = (status: 'online' | 'busy' | 'away' | 'offline') =>
      mount(PPresenceIndicator, { props: { status } }).html()
    expect(html('online')).toContain('--p-color-feedback-success')
    expect(html('busy')).toContain('--p-color-feedback-error')
    expect(html('away')).toContain('--p-color-feedback-warning')
    expect(html('offline')).toContain('--p-color-feedback-neutral')
  })
})
