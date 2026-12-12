import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { reactive } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import UApp from '@nuxt/ui/components/App.vue'
import { resetAnnouncer } from '../../composables/useAnnouncer'
import type { AiDraft } from '../../types'
import { PAiDraftPanel } from './index'

const polite = () => document.querySelector('[data-platform-announcer="polite"]')?.textContent ?? ''

beforeEach(resetAnnouncer)
afterEach(resetAnnouncer)

function render(draft: Partial<AiDraft> = {}) {
  const props = reactive({
    draft: { text: 'Refunds take 5 working days.', status: 'ready', ...draft } as AiDraft,
  })
  const events: Array<[string, unknown]> = []
  const log = (n: string) => (v?: unknown) => events.push([n, v])
  const wrapper = mount(
    {
      components: { UApp, PAiDraftPanel },
      setup: () => ({ props, log }),
      template:
        '<UApp><PAiDraftPanel v-bind="props" @approve="log(\'approve\')($event)" @edit="log(\'edit\')($event)" @discard="log(\'discard\')()" @retry="log(\'retry\')()" /></UApp>',
    },
    { attachTo: document.body },
  )
  return { wrapper, props, events }
}

const button = (w: ReturnType<typeof mount>, text: string) =>
  w.findAll('button').find((b) => b.text().includes(text))!

describe('PAiDraftPanel', () => {
  it('marks the draft as AI, with its sources and confidence', () => {
    const { wrapper } = render({ sources: ['Refund policy'], confidence: 0.8 })
    expect(wrapper.text()).toContain('AI')
    expect(wrapper.text()).toContain('AI draft')
    expect(wrapper.text()).toContain('Based on Refund policy')
    expect(wrapper.text()).toContain('Confidence 80%')
  })

  it('can be approved, edited or discarded, each in one action', async () => {
    const { wrapper, events } = render()
    await button(wrapper, 'Approve and send').trigger('click')
    expect(events).toContainEqual(['approve', 'Refunds take 5 working days.'])
    await button(wrapper, 'Discard').trigger('click')
    expect(events).toContainEqual(['discard', undefined])
  })

  it('edits in place, saves the change and can cancel', async () => {
    const { wrapper, events } = render()
    await button(wrapper, 'Edit').trigger('click')
    const textarea = wrapper.get('textarea')
    expect((textarea.element as HTMLTextAreaElement).value).toBe('Refunds take 5 working days.')
    await textarea.setValue('Refunds take 3 working days.')
    await button(wrapper, 'Save changes').trigger('click')
    expect(events).toContainEqual(['edit', 'Refunds take 3 working days.'])
    expect(wrapper.find('textarea').exists()).toBe(false)

    await button(wrapper, 'Edit').trigger('click')
    await button(wrapper, 'Cancel').trigger('click')
    expect(wrapper.find('textarea').exists()).toBe(false)
  })

  it('while the AI is writing, shows it and cannot approve or edit, but can still discard', () => {
    const { wrapper } = render({ status: 'streaming', text: 'Refunds take' })
    expect(wrapper.get('[role="status"]').text()).toContain('AI is writing')
    expect(button(wrapper, 'Approve and send').attributes('disabled')).toBeDefined()
    expect(button(wrapper, 'Edit').attributes('disabled')).toBeDefined()
    expect(button(wrapper, 'Discard').attributes('disabled')).toBeUndefined()
    expect(wrapper.get('[aria-busy="true"]').attributes('aria-live')).toBe('off')
  })

  it('announces the draft once, when it is complete, not for each word', async () => {
    const { props } = render({ status: 'streaming', text: 'R' })
    props.draft = { text: 'Refunds', status: 'streaming' }
    props.draft = { text: 'Refunds take 5 days', status: 'streaming' }
    await flushPromises()
    await new Promise((r) => setTimeout(r, 60))
    expect(polite()).toBe('')
    props.draft = { text: 'Refunds take 5 days', status: 'ready' }
    await flushPromises()
    await vi.waitFor(() => expect(polite()).toBe('AI draft ready'))
  })

  it('says when the AI is unavailable and offers a retry and a way out', async () => {
    const { wrapper, events } = render({ status: 'error', text: '' })
    expect(wrapper.text()).toContain('AI is unavailable')
    expect(wrapper.text()).toContain('You can write the reply yourself')
    expect(wrapper.text()).not.toContain('Approve and send')
    await button(wrapper, 'Try again').trigger('click')
    expect(events).toContainEqual(['retry', undefined])
    await button(wrapper, 'Discard').trigger('click')
    expect(events).toContainEqual(['discard', undefined])
  })
})
