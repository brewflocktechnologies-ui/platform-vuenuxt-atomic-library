import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { PPresenceToggle } from './index'

describe('PPresenceToggle', () => {
  it('writes the status and says that pressing changes it', () => {
    const w = mount(PPresenceToggle, { props: { status: 'online' } })
    expect(w.text()).toBe('Online')
    expect(w.get('button').attributes('aria-label')).toBe('Your status: Online. Change')
  })

  it('asks to switch', async () => {
    const w = mount(PPresenceToggle, { props: { status: 'offline' } })
    await w.get('button').trigger('click')
    expect(w.emitted('toggle')).toHaveLength(1)
    expect(w.get('button').attributes('data-status')).toBe('offline')
  })
})
