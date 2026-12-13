import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { PThreePaneLayout } from './index'

const slots = { filters: '<nav>Filters</nav>', list: '<ul>List</ul>', thread: '<p>Thread</p>' }

describe('PThreePaneLayout', () => {
  it('lays out three panes in reading order', () => {
    const w = mount(PThreePaneLayout, { slots })
    expect(w.text().replace(/\s+/g, '')).toBe('FiltersListThread')
    expect(w.classes()).toContain('grid-cols-[220px_300px_minmax(0,1fr)]')
  })

  it('uses two panes without filters, and says when nothing is open', () => {
    const w = mount(PThreePaneLayout, { slots: { list: slots.list } })
    expect(w.classes()).toContain('grid-cols-[280px_minmax(0,1fr)]')
    expect(w.text()).toContain('Select a conversation')
  })

  it('shows one pane alone', async () => {
    const w = mount(PThreePaneLayout, { props: { single: 'list' }, slots })
    expect(w.text()).toBe('List')
    await w.setProps({ single: 'thread' })
    expect(w.text()).toBe('Thread')
  })
})
