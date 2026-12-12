import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import UApp from '@nuxt/ui/components/App.vue'
import { PMessageBubble } from './index'

const render = (props: Record<string, unknown>) =>
  mount({
    components: { UApp, PMessageBubble },
    setup: () => ({ props }),
    template: '<UApp><PMessageBubble v-bind="props" /></UApp>',
  })

const authors = ['customer', 'ai', 'agent', 'system', 'note'] as const

describe('PMessageBubble', () => {
  it('shows the text for every author, and who wrote it for screen readers', () => {
    for (const author of authors) {
      const w = render({ author, text: 'Hello there' })
      expect(w.text()).toContain('Hello there')
      expect(w.find('.sr-only').text()).toMatch(/:$/)
      expect(w.get('[data-author]').attributes('data-author')).toBe(author)
    }
  })

  it('looks different for each author: side, variant and colour', () => {
    const html = Object.fromEntries(
      authors.map((a) => [a, render({ author: a, text: 'x' }).html()]),
    )
    expect(html.agent).toContain('bg-primary')
    expect(html.ai).toContain('text-info')
    expect(html.note).toContain('text-warning')
    expect(new Set(Object.values(html)).size).toBe(authors.length)
  })

  it('marks an AI message with the AI label, and keeps it overrulable by showing its sources', () => {
    const w = render({
      author: 'ai',
      text: 'Refunds take 5 days',
      ai: { sources: ['Refund policy'], confidence: 0.9 },
    })
    expect(w.text()).toContain('AI')
    expect(w.text()).toContain('Refund policy')
  })

  it('makes a private note unmissable with a label and a lock', () => {
    const w = render({ author: 'note', text: 'Customer is a VIP' })
    expect(w.text()).toContain('Private note')
    expect(w.html()).toContain('lock')
  })

  it('does not show an AI label on messages from people', () => {
    for (const author of ['customer', 'agent', 'note'] as const) {
      expect(render({ author, text: 'x' }).html()).not.toContain('sparkles')
    }
  })

  it('shows time and delivery status for a message the agent sent', () => {
    const w = render({ author: 'agent', text: 'On it', at: '2026-12-14T09:55:00Z', status: 'read' })
    expect(w.find('time').exists()).toBe(true)
    expect(w.text()).toContain('Read')
  })

  it('does not show a delivery status on a customer message', () => {
    expect(render({ author: 'customer', text: 'Hi', status: 'read' }).text()).not.toContain('Read')
  })

  it('keeps line breaks and does not interpret markup in the text', () => {
    const w = render({ author: 'customer', text: 'Line one\n<b>bold</b>' })
    expect(w.html()).toContain('whitespace-pre-wrap')
    expect(w.find('b').exists()).toBe(false)
    expect(w.text()).toContain('<b>bold</b>')
  })
})
