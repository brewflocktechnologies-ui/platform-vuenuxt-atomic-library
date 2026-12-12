import { afterEach, describe, expect, it } from 'vitest'
import { reactive } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import UApp from '@nuxt/ui/components/App.vue'
import UDashboardGroup from '@nuxt/ui/components/DashboardGroup.vue'
import { resetShortcuts } from '../../composables/useShortcuts'
import { setViewport } from '../../../tests/viewport'
import { PInboxLayout } from './index'

afterEach(resetShortcuts)

function render(
  width: number,
  initial: Record<string, unknown> = {},
  slots = ['list-header', 'list', 'thread-header', 'thread', 'composer', 'contact'],
) {
  setViewport(width)
  const props = reactive<Record<string, unknown>>({ ...initial })
  const events: Array<[string, unknown]> = []
  const wrapper = mount(
    {
      components: { UApp, UDashboardGroup, PInboxLayout },
      setup: () => ({
        props,
        log: (n: string) => (v?: unknown) => (
          events.push([n, v]),
          n === 'open' && (props.contactOpen = v)
        ),
      }),
      template: `<UApp><UDashboardGroup><PInboxLayout v-bind="props" @back="log('back')()" @update:contactOpen="log('open')($event)">${slots.map((s) => `<template #${s}><div data-slot-name="${s}">${s}</div></template>`).join('')}</PInboxLayout></UDashboardGroup></UApp>`,
    },
    { attachTo: document.body },
  )
  return { wrapper, props, events }
}

const sections = (w: ReturnType<typeof mount>) =>
  w.findAll('section').map((s) => s.attributes('aria-label'))

describe('PInboxLayout', () => {
  it('shows three named panes on a wide screen', () => {
    const { wrapper } = render(1440)
    expect(sections(wrapper)).toEqual(['Conversation list', 'Conversation', 'Contact details'])
    for (const name of ['list-header', 'list', 'thread-header', 'thread', 'composer', 'contact']) {
      expect(wrapper.find(`[data-slot-name="${name}"]`).exists()).toBe(true)
    }
  })

  it('shows two panes on a medium screen, with the contact in a slide-over that a button opens', async () => {
    const { wrapper, events } = render(1024)
    expect(sections(wrapper)).toEqual(['Conversation list', 'Conversation'])
    const show = wrapper.get('[aria-label="Show contact details"]')
    await show.trigger('click')
    expect(events).toContainEqual(['open', true])
    await flushPromises()
    expect(document.body.querySelector('[role="dialog"]')?.textContent).toContain('contact')
  })

  it('shows one pane on a narrow screen: the list, then the conversation with a back button', async () => {
    const list = render(480)
    expect(sections(list.wrapper)).toEqual(['Conversation list'])
    const open = render(480, { selected: true })
    expect(sections(open.wrapper)).toEqual(['Conversation'])
    await open.wrapper.get('[aria-label="Back to conversations"]').trigger('click')
    expect(open.events).toContainEqual(['back', undefined])
  })

  it('has no back button when there is room for the list beside the conversation', () => {
    expect(render(1440).wrapper.find('[aria-label="Back to conversations"]').exists()).toBe(false)
  })

  it('jumps between the panes with Alt+1, Alt+2 and Alt+3', () => {
    render(1440)
    const alt = (key: string) =>
      document.body.dispatchEvent(
        new KeyboardEvent('keydown', { key, altKey: true, bubbles: true, cancelable: true }),
      )
    alt('1')
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Conversation list')
    alt('2')
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Conversation')
    alt('3')
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Contact details')
  })

  it('leaves out the contact pane when there is none', () => {
    const { wrapper } = render(1440, {}, ['list', 'thread'])
    expect(sections(wrapper)).toEqual(['Conversation list', 'Conversation'])
  })
})
