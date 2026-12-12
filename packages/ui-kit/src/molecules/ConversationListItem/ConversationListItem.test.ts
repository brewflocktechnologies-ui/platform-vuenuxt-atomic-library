import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import UApp from '@nuxt/ui/components/App.vue'
import { PConversationListItem } from './index'

const base = {
  contactName: 'Ada Lovelace',
  preview: 'I was charged twice for my order',
  lastAt: new Date(Date.now() - 5 * 60_000),
  owner: 'ai',
}
const render = (props: Record<string, unknown> = {}, attrs: Record<string, unknown> = {}) =>
  mount({
    components: { UApp, PConversationListItem },
    setup: () => ({ props: { ...base, ...props }, attrs }),
    template: '<UApp><PConversationListItem v-bind="{ ...props, ...attrs }" /></UApp>',
  })

describe('PConversationListItem', () => {
  it('is one button with the contact, the preview, the time and the owner', () => {
    const w = render()
    expect(w.findAll('button')).toHaveLength(1)
    const text = w.text()
    expect(text).toContain('Ada Lovelace')
    expect(text).toContain('I was charged twice')
    expect(text).toContain('5 minutes ago')
    expect(text).toContain('AI')
  })

  it('takes its height from the row-height token, so density changes it', () => {
    expect(render().html()).toContain('h-(--p-conversation-row-height)')
  })

  it('marks the selected row for screen readers and by variant', () => {
    const selected = render({ selected: true }).get('button')
    expect(selected.attributes('aria-current')).toBe('true')
    expect(selected.classes()).toContain('bg-elevated')
    expect(render().get('button').classes()).not.toContain('bg-elevated')
    expect(render().get('button').attributes('aria-current')).toBeUndefined()
  })

  it('shows an unread count and says it in words', () => {
    const w = render({ unread: 3 })
    expect(w.text()).toContain('3')
    expect(
      w
        .findAll('.sr-only')
        .map((e) => e.text())
        .join(' '),
    ).toContain('3 unread')
  })

  it('shows the SLA timer only when a deadline is given', () => {
    expect(render().find('[role="timer"]').exists()).toBe(false)
    expect(
      render({ slaDueAt: new Date(Date.now() + 120_000) })
        .find('[role="timer"]')
        .exists(),
    ).toBe(true)
  })

  it('emits click', async () => {
    let clicks = 0
    await render({}, { onClick: () => clicks++ })
      .get('button')
      .trigger('click')
    expect(clicks).toBe(1)
  })

  it('truncates long text instead of growing the row', () => {
    const w = render({ contactName: 'N'.repeat(200), preview: 'p'.repeat(400) })
    expect(w.html()).toContain('truncate')
  })
})
