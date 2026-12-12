import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { reactive } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import UApp from '@nuxt/ui/components/App.vue'
import { resetAnnouncer } from '../../composables/useAnnouncer'
import type { FilterState } from '../../types'
import { PFilterBar } from './index'

const polite = () => document.querySelector('[data-platform-announcer="polite"]')?.textContent ?? ''
beforeEach(resetAnnouncer)
afterEach(resetAnnouncer)

function render(initial: Partial<FilterState> = {}) {
  const state = reactive<{ model: FilterState }>({
    model: { tab: 'mine', search: '', chips: [], ...initial },
  })
  const events: FilterState[] = []
  const wrapper = mount(
    {
      components: { UApp, PFilterBar },
      setup: () => ({ state, set: (v: FilterState) => (events.push(v), (state.model = v)) }),
      template: '<UApp><PFilterBar :model-value="state.model" @update:modelValue="set" /></UApp>',
    },
    { attachTo: document.body },
  )
  return { wrapper, state, events }
}

describe('PFilterBar', () => {
  it('has Mine, Queue, AI and All as tabs, with the current one selected', () => {
    const { wrapper } = render({ tab: 'queue' })
    const tabs = wrapper.findAll('[role="tab"]')
    expect(tabs.map((t) => t.text())).toEqual(['Mine', 'Queue', 'AI', 'All'])
    expect(tabs.find((t) => t.attributes('aria-selected') === 'true')!.text()).toBe('Queue')
  })

  it('is a search landmark with a name', () => {
    expect(render().wrapper.get('[aria-label="Filters"]').attributes('role')).toBe('search')
  })

  it('changes tab', async () => {
    const { wrapper, events } = render()
    const all = wrapper.findAll('[role="tab"]')[3]!
    await all.trigger('mousedown')
    await all.trigger('click')
    await flushPromises()
    expect(events.at(-1)?.tab).toBe('all')
  })

  it('passes the search text through', async () => {
    const { wrapper, events } = render()
    await wrapper.get('input').setValue('refund')
    expect(events.at(-1)?.search).toBe('refund')
  })

  it('shows chips with a named remove button and a clear all that keeps the tab', async () => {
    const { wrapper, events } = render({
      tab: 'ai',
      search: 'x',
      chips: [
        { id: 'unread', label: 'Unread' },
        { id: 'sla', label: 'Due soon' },
      ],
    })
    expect(wrapper.text()).toContain('Unread')
    await wrapper.get('[aria-label="Remove filter Unread"]').trigger('click')
    expect(events.at(-1)?.chips.map((c) => c.id)).toEqual(['sla'])
    const clear = wrapper.findAll('button').find((b) => b.text() === 'Clear all')!
    await clear.trigger('click')
    expect(events.at(-1)).toEqual({ tab: 'ai', search: '', chips: [] })
  })

  it('shows no chip area without chips', () => {
    expect(render().wrapper.find('ul').exists()).toBe(false)
  })

  it('announces how many filters are active when that changes, but not for the tab', async () => {
    const { state } = render()
    state.model = { ...state.model, tab: 'all' }
    await flushPromises()
    await new Promise((r) => setTimeout(r, 60))
    expect(polite()).toBe('')
    state.model = { ...state.model, chips: [{ id: 'unread', label: 'Unread' }], search: 'refund' }
    await flushPromises()
    await vi.waitFor(() => expect(polite()).toBe('2 filters active'))
    state.model = { ...state.model, chips: [], search: '' }
    await flushPromises()
    await vi.waitFor(() => expect(polite()).toBe('Filters cleared'))
  })
})
