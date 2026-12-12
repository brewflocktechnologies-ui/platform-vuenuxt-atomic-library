import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { reactive } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import UApp from '@nuxt/ui/components/App.vue'
import { resetAnnouncer } from '../../composables/useAnnouncer'
import type { ChatMessage } from '../../types'
import { PChatThread } from './index'

const NOW = Date.parse('2026-12-14T10:00:00Z')
const msg = (
  id: number,
  author: ChatMessage['author'],
  text = `Message ${id}`,
  at = NOW - (20 - id) * 60_000,
): ChatMessage => ({ id: String(id), author, text, at })

const render = (initial: Record<string, unknown>) => {
  // A reactive props object, so a test can change what the thread shows after it has mounted.
  const props = reactive<Record<string, unknown>>({ ...initial })
  const wrapper = mount(
    {
      components: { UApp, PChatThread },
      setup: () => ({ props }),
      template: '<UApp><PChatThread v-bind="props" /></UApp>',
    },
    { attachTo: document.body },
  )
  return Object.assign(wrapper, { props })
}

const polite = () => document.querySelector('[data-platform-announcer="polite"]')?.textContent ?? ''

beforeEach(() => {
  resetAnnouncer()
})
afterEach(resetAnnouncer)

/** Gives the scroll area a size, since jsdom has no layout. */
function geometry(
  el: HTMLElement,
  { scrollHeight = 1000, clientHeight = 400, scrollTop = 600 } = {},
) {
  Object.defineProperties(el, {
    scrollHeight: { configurable: true, value: scrollHeight },
    clientHeight: { configurable: true, value: clientHeight },
    scrollTop: { configurable: true, writable: true, value: scrollTop },
  })
}

describe('PChatThread', () => {
  it('is a labelled log that does not announce by itself', () => {
    const w = render({ messages: [msg(1, 'customer'), msg(2, 'agent')] })
    const log = w.get('[role="log"]')
    expect(log.attributes('aria-label')).toBe('Messages')
    expect(log.attributes('aria-live')).toBe('off')
    expect(log.findAll('[data-author]')).toHaveLength(2)
  })

  it('puts a date line before the first message of each day', () => {
    const w = render({
      messages: [
        msg(1, 'customer', 'a', NOW - 26 * 3600_000),
        msg(2, 'agent', 'b', NOW - 25 * 3600_000),
        msg(3, 'customer', 'c', NOW - 60_000),
      ],
    })
    expect(w.findAll('[role="separator"]')).toHaveLength(2)
  })

  it('shows typing at the end', () => {
    const w = render({ messages: [msg(1, 'customer')], typing: 'Ada' })
    expect(w.text()).toContain('Ada is typing')
  })

  it('reads out a new message from the customer or the AI, politely', async () => {
    const w = render({ messages: [msg(1, 'customer')] })
    w.props.messages = [msg(1, 'customer'), msg(2, 'customer', 'Where is my order?')]
    await vi.waitFor(() => expect(polite()).toContain('Customer: Where is my order?'))
  })

  it('does not read out the agent’s own messages', async () => {
    const w = render({ messages: [msg(1, 'customer')] })
    w.props.messages = [msg(1, 'customer'), msg(2, 'agent', 'On it')]
    await flushPromises()
    await new Promise((r) => setTimeout(r, 60))
    expect(polite()).not.toContain('On it')
  })

  it('keeps the place of an agent who scrolled up and offers a "New messages" button', async () => {
    const w = render({ messages: [msg(1, 'customer'), msg(2, 'agent')] })
    await flushPromises() // the first scroll to the end happens after mount
    const log = w.get('[role="log"]').element as HTMLElement
    geometry(log, { scrollTop: 100 })
    await w.get('[role="log"]').trigger('scroll')
    expect(w.text()).not.toContain('New messages')
    w.props.messages = [msg(1, 'customer'), msg(2, 'agent'), msg(3, 'customer', 'Hello?')]
    await flushPromises()
    expect(log.scrollTop).toBe(100)
    expect(w.text()).toContain('New messages (1)')
    await w.get('button').trigger('click')
    expect(log.scrollTop).toBe(1000)
    expect(w.text()).not.toContain('New messages')
  })

  it('always shows the agent’s own message', async () => {
    const w = render({ messages: [msg(1, 'customer')] })
    await flushPromises()
    const log = w.get('[role="log"]').element as HTMLElement
    geometry(log, { scrollTop: 0 })
    await w.get('[role="log"]').trigger('scroll')
    w.props.messages = [msg(1, 'customer'), msg(2, 'agent', 'On it')]
    await flushPromises()
    expect(log.scrollTop).toBe(1000)
  })

  it('shows loading, empty and error states', async () => {
    const loading = render({ messages: [], state: 'loading' })
    expect(loading.find('[aria-busy="true"]').exists()).toBe(true)
    expect(loading.get('[role="status"]').text()).toContain('Loading messages')
    expect(render({ messages: [] }).text()).toContain('No messages yet')
    let retried = 0
    const error = render({ messages: [], state: 'error', onRetry: () => retried++ })
    await error.get('button').trigger('click')
    expect(retried).toBe(1)
  })
})
