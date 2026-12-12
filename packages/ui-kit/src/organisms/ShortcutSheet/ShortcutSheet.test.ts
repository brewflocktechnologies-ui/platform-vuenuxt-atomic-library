import { afterEach, describe, expect, it } from 'vitest'
import { reactive } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import UApp from '@nuxt/ui/components/App.vue'
import { resetShortcuts, useShortcuts } from '../../composables/useShortcuts'
import { PShortcutSheet } from './index'

afterEach(resetShortcuts)

function render(open = true) {
  useShortcuts([
    {
      keys: 'j',
      description: 'Next conversation',
      scope: 'Conversations',
      handler: () => undefined,
    },
    {
      keys: 'k',
      description: 'Previous conversation',
      scope: 'Conversations',
      handler: () => undefined,
    },
    { keys: 'Shift+Enter', description: 'New line', scope: 'Composer', handler: () => undefined },
  ])
  const props = reactive({ open })
  const events: boolean[] = []
  const wrapper = mount(
    {
      components: { UApp, PShortcutSheet },
      setup: () => ({ props, log: (v: boolean) => (events.push(v), (props.open = v)) }),
      template: '<UApp><PShortcutSheet v-bind="props" @update:open="log" /></UApp>',
    },
    { attachTo: document.body },
  )
  return { wrapper, props, events }
}

const dialog = () => document.body.querySelector('[role="dialog"]')

describe('PShortcutSheet', () => {
  it('lists every registered shortcut, grouped by where it applies', async () => {
    render()
    await flushPromises()
    const text = dialog()!.textContent!
    expect(text).toContain('Keyboard shortcuts')
    expect(text).toContain('Conversations')
    expect(text).toContain('Next conversation')
    expect(text).toContain('Composer')
    expect(text).toContain('New line')
    // The sheet registers "?" itself, so it lists itself too.
    expect(text).toContain('Show keyboard shortcuts')
  })

  it('shows keys as separate caps', async () => {
    render()
    await flushPromises()
    const rows = [...dialog()!.querySelectorAll('dl > div')]
    const newLine = rows.find((r) => r.textContent?.includes('New line'))!
    expect([...newLine.querySelectorAll('kbd')].map((k) => k.textContent)).toEqual([
      'Shift',
      'Enter',
    ])
  })

  it('filters by what you type, and says when nothing matches', async () => {
    render()
    await flushPromises()
    const input = dialog()!.querySelector('input') as HTMLInputElement
    input.value = 'previous'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await flushPromises()
    expect(dialog()!.textContent).toContain('Previous conversation')
    expect(dialog()!.textContent).not.toContain('Next conversation')
    input.value = 'zzzz'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await flushPromises()
    expect(dialog()!.textContent).toContain('No shortcuts match')
  })

  it('opens with ? from anywhere', async () => {
    const { events } = render(false)
    expect(dialog()).toBeNull()
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: '?', shiftKey: true, bubbles: true, cancelable: true }),
    )
    expect(events).toEqual([true])
  })
})
