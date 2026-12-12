import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import UApp from '@nuxt/ui/components/App.vue'
import { resetAnnouncer } from '../../composables/useAnnouncer'
import type { HandoffPacket } from '../../types'
import { PHandoffPacketCard } from './index'

const assertive = () =>
  document.querySelector('[data-platform-announcer="assertive"]')?.textContent ?? ''
beforeEach(resetAnnouncer)
afterEach(resetAnnouncer)

const packet: HandoffPacket = {
  reason: 'refund',
  summary: 'Customer asked for a refund over $200.',
  customerAsk: 'Refund the second charge for order 1042.',
  attempted: ['Checked the order', 'Offered store credit'],
  suggestedAction: 'Approve the refund.',
  slaDueAt: new Date(Date.now() + 8 * 60_000),
}

function render(props: Record<string, unknown> = {}) {
  const events: Array<[string, unknown]> = []
  const log = (n: string) => (v?: unknown) => events.push([n, v])
  const wrapper = mount(
    {
      components: { UApp, PHandoffPacketCard },
      setup: () => ({ props: { packet, ...props }, log }),
      template:
        '<UApp><PHandoffPacketCard v-bind="props" @take-over="log(\'takeOver\')()" @hand-back="log(\'handBack\')($event)" /></UApp>',
    },
    { attachTo: document.body },
  )
  return { wrapper, events }
}

const button = (w: ReturnType<typeof mount>, text: string) =>
  w.findAll('button').find((b) => b.text().includes(text))!

describe('PHandoffPacketCard', () => {
  it('says what happened in plain words: who handed it over, why, what the customer wants and what the AI tried', () => {
    const { wrapper } = render()
    const text = wrapper.text()
    expect(text).toContain('Handed to you by AI')
    expect(text).toContain('Customer asked for a refund over $200.')
    expect(text).toContain('Refund request')
    expect(text).toContain('Refund the second charge for order 1042.')
    expect(text).toContain('Checked the order')
    expect(text).toContain('Offered store credit')
    expect(text).toContain('Approve the refund.')
    expect(wrapper.find('[role="timer"]').exists()).toBe(true)
  })

  it('is a named region and omits what it does not have', () => {
    const { wrapper } = render({ packet: { reason: 'other', summary: 'Needs a look.' } })
    expect(wrapper.get('[role="region"]').attributes('aria-label')).toBe('Handed to you by AI')
    expect(wrapper.text()).not.toContain('What the AI tried')
    expect(wrapper.find('[role="timer"]').exists()).toBe(false)
  })

  it('takes over in one action', async () => {
    const { wrapper, events } = render()
    await button(wrapper, 'Take over').trigger('click')
    expect(events).toContainEqual(['takeOver', undefined])
  })

  it('hands back with an instruction, after a confirmation step', async () => {
    const { wrapper, events } = render()
    await button(wrapper, 'Hand back to AI').trigger('click')
    expect(wrapper.text()).toContain('Instruction for the AI')
    // The label is tied to the text box, so the box has a name for screen readers.
    const area = wrapper.get('textarea')
    expect(wrapper.get(`label[for="${area.attributes('id')}"]`).text()).toBe(
      'Instruction for the AI',
    )
    await wrapper.get('textarea').setValue('  Ask for the order number first  ')
    await button(wrapper, 'Hand back with this instruction').trigger('click')
    expect(events).toContainEqual(['handBack', 'Ask for the order number first'])
    expect(wrapper.find('textarea').exists()).toBe(false)
  })

  it('can cancel handing back', async () => {
    const { wrapper, events } = render()
    await button(wrapper, 'Hand back to AI').trigger('click')
    await button(wrapper, 'Cancel').trigger('click')
    expect(wrapper.find('textarea').exists()).toBe(false)
    expect(events.filter(([n]) => n === 'handBack')).toHaveLength(0)
  })

  it('interrupts once when it appears, because the agent has to act', async () => {
    render()
    await flushPromises()
    await vi.waitFor(() =>
      expect(assertive()).toBe('Conversation handed to you by AI: Refund request'),
    )
  })

  it('stays quiet when asked not to announce (for a card that is already on screen)', async () => {
    render({ announceOnShow: false })
    await flushPromises()
    await new Promise((r) => setTimeout(r, 60))
    expect(document.querySelector('[data-platform-announcer]')).toBeNull()
  })
})
