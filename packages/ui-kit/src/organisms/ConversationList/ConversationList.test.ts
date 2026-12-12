import { afterEach, describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import UApp from '@nuxt/ui/components/App.vue'
import { resetShortcuts } from '../../composables/useShortcuts'
import type { ConversationSummary } from '../../types'
import { PConversationList } from './index'

afterEach(resetShortcuts)

const make = (n: number): ConversationSummary[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `c${i}`,
    contactName: `Customer ${i}`,
    preview: 'Where is my order?',
    lastAt: new Date(Date.now() - i * 60_000),
    owner: (['ai', 'queue', 'me', 'teammate'] as const)[i % 4]!,
    unread: i % 5 === 0 ? 2 : 0,
  }))

const render = (props: Record<string, unknown> = {}) => {
  const events: Array<[string, unknown]> = []
  const wrapper = mount(
    {
      components: { UApp, PConversationList },
      setup: () => ({ props, log: (name: string, v: unknown) => events.push([name, v]) }),
      template:
        '<UApp><PConversationList v-bind="props" @update:modelValue="log(\'update\', $event)" @select="log(\'select\', $event.id)" @retry="log(\'retry\', 1)" /></UApp>',
    },
    { attachTo: document.body },
  )
  return { wrapper, events }
}

describe('PConversationList', () => {
  it('is a labelled listbox of options', async () => {
    const { wrapper } = render({ conversations: make(5) })
    await flushPromises()
    const list = wrapper.get('[role="listbox"]')
    expect(list.attributes('aria-label')).toBe('Conversations')
    expect(list.attributes('tabindex')).toBe('0')
    expect(wrapper.findAll('[role="option"]')).toHaveLength(5)
  })

  it('renders only the rows in view, so thousands of conversations stay fast', async () => {
    const { wrapper } = render({ conversations: make(5000), viewportHeight: 640 })
    await flushPromises()
    const rendered = wrapper.findAll('[role="option"]').length
    expect(rendered).toBeGreaterThan(5)
    expect(rendered).toBeLessThan(40)
  })

  it('marks the open conversation as selected', async () => {
    const { wrapper } = render({ conversations: make(5), modelValue: 'c2' })
    await flushPromises()
    const selected = wrapper.findAll('[aria-selected="true"]')
    expect(selected).toHaveLength(1)
    expect(selected[0]!.text()).toContain('Customer 2')
  })

  it('opens a conversation on click', async () => {
    const { wrapper, events } = render({ conversations: make(5) })
    await flushPromises()
    await wrapper.findAll('[role="option"]')[3]!.trigger('click')
    expect(events).toContainEqual(['update', 'c3'])
    expect(events).toContainEqual(['select', 'c3'])
  })

  it('moves with the arrow keys and opens with Enter, without leaving the list', async () => {
    const { wrapper, events } = render({ conversations: make(5) })
    await flushPromises()
    const list = wrapper.get('[role="listbox"]')
    await list.trigger('keydown', { key: 'ArrowDown' })
    await list.trigger('keydown', { key: 'ArrowDown' })
    expect(list.attributes('aria-activedescendant')).toContain('-row-c2')
    await list.trigger('keydown', { key: 'Enter' })
    expect(events).toContainEqual(['update', 'c2'])
    await list.trigger('keydown', { key: 'End' })
    expect(list.attributes('aria-activedescendant')).toContain('-row-c4')
    await list.trigger('keydown', { key: 'Home' })
    expect(list.attributes('aria-activedescendant')).toContain('-row-c0')
    await list.trigger('keydown', { key: 'ArrowUp' })
    expect(list.attributes('aria-activedescendant')).toContain('-row-c0')
  })

  it('opens the next and previous conversation with j and k', async () => {
    const { events } = render({ conversations: make(5), modelValue: 'c1' })
    await flushPromises()
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true }))
    await flushPromises()
    expect(events).toContainEqual(['update', 'c2'])
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', bubbles: true }))
    await flushPromises()
    expect(events).toContainEqual(['update', 'c1'])
  })

  it('shows a loading placeholder that is busy and announced', () => {
    const { wrapper } = render({ conversations: [], state: 'loading' })
    expect(wrapper.find('[aria-busy="true"]').exists()).toBe(true)
    expect(wrapper.get('[role="status"]').text()).toContain('Loading conversations')
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
  })

  it('shows an empty state with no conversations', () => {
    const { wrapper } = render({ conversations: [] })
    expect(wrapper.text()).toContain('No conversations yet')
  })

  it('shows an error with a retry', async () => {
    const { wrapper, events } = render({ conversations: [], state: 'error' })
    expect(wrapper.text()).toContain('Something went wrong')
    await wrapper.get('button').trigger('click')
    expect(events).toContainEqual(['retry', 1])
  })
})
