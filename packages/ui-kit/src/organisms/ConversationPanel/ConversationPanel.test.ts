import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { PConversationPanel } from './index'

const props = {
  threadId: 'a',
  name: 'Sarah',
  subtitle: 'Web chat · Waiting',
  messages: [
    { id: '1', side: 'start' as const, author: 'Customer', text: 'Hi' },
    { id: '2', side: 'end' as const, author: 'AI agent', text: 'Hello\nthere' },
  ],
}

describe('PConversationPanel', () => {
  it('names the region, the person and who wrote each message', () => {
    const w = mount(PConversationPanel, {
      props,
      slots: { action: '<button>Take over</button>', reply: '<form />' },
    })
    expect(w.get('section').attributes('aria-label')).toBe('Conversation with Sarah')
    expect(w.get('h2').text()).toBe('Sarah')
    const messages = w.findAll('[data-part="message"]')
    expect(messages.map((m) => m.attributes('data-side'))).toEqual(['start', 'end'])
    expect(messages[0]!.text()).toBe('Customer: Hi')
    expect(w.get('[role="region"]').attributes('tabindex')).toBe('0')
    expect(w.get('header button').text()).toBe('Take over')
    expect(w.find('form').exists()).toBe(true)
  })

  it('offers to try again after a failure', async () => {
    const w = mount(PConversationPanel, { props: { ...props, state: 'error' } })
    expect(w.get('[role="alert"]').text()).toContain('Messages could not be loaded.')
    await w.get('[data-part="link-action"]').trigger('click')
    expect(w.emitted('retry')).toHaveLength(1)
  })

  it('shows placeholders while loading', () => {
    const w = mount(PConversationPanel, { props: { ...props, state: 'loading' } })
    expect(w.get('[role="status"]').text()).toContain('Loading messages')
    expect(w.find('[data-part="message"]').exists()).toBe(false)
  })
})
