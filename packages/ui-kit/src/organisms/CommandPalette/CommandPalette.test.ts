import { afterEach, describe, expect, it, vi } from 'vitest'
import { reactive } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import UApp from '@nuxt/ui/components/App.vue'
import { resetShortcuts } from '../../composables/useShortcuts'
import { PCommandPalette } from './index'

afterEach(resetShortcuts)

function render(initial: Record<string, unknown> = {}) {
  const select = vi.fn()
  const props = reactive<Record<string, unknown>>({
    open: true,
    groups: [
      {
        id: 'actions',
        label: 'Actions',
        items: [
          { id: 'take', label: 'Take over', icon: 'i-lucide-hand', kbds: ['t'], onSelect: select },
        ],
      },
      {
        id: 'canned',
        label: 'Saved replies',
        items: [{ id: 'refund', label: 'Refund policy', onSelect: select }],
      },
    ],
    ...initial,
  })
  const events: boolean[] = []
  const wrapper = mount(
    {
      components: { UApp, PCommandPalette },
      setup: () => ({ props, log: (v: boolean) => (events.push(v), (props.open = v)) }),
      template: '<UApp><PCommandPalette v-bind="props" @update:open="log" /></UApp>',
    },
    { attachTo: document.body },
  )
  return { wrapper, props, events, select }
}

const dialog = () => document.body.querySelector('[role="dialog"]')

describe('PCommandPalette', () => {
  it('is a dialog with a title, a search box and the groups', async () => {
    render()
    await flushPromises()
    const d = dialog()!
    expect(d).not.toBeNull()
    expect(d.textContent).toContain('Command palette')
    expect(d.querySelector('input')).not.toBeNull()
    expect(d.textContent).toContain('Actions')
    expect(d.textContent).toContain('Take over')
    expect(d.textContent).toContain('Saved replies')
  })

  it('is closed when open is false', async () => {
    render({ open: false })
    await flushPromises()
    expect(dialog()).toBeNull()
  })

  it('shows recent items first', async () => {
    render({ recent: [{ id: 'r', label: 'Ada Lovelace', onSelect: () => undefined }] })
    await flushPromises()
    const text = dialog()!.textContent!
    expect(text.indexOf('Recent')).toBeLessThan(text.indexOf('Actions'))
  })

  it('runs the chosen item and closes', async () => {
    const { events, select } = render()
    await flushPromises()
    const item = [...dialog()!.querySelectorAll('[role="option"]')].find((o) =>
      o.textContent?.includes('Take over'),
    ) as HTMLElement
    item.click()
    await flushPromises()
    expect(select).toHaveBeenCalledTimes(1)
    expect(events.at(-1)).toBe(false)
  })

  it('opens and closes with Mod+K, even from a text box', async () => {
    const { events } = render({ open: false })
    const input = document.createElement('input')
    document.body.appendChild(input)
    input.focus()
    const mod = /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent)
      ? { metaKey: true }
      : { ctrlKey: true }
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'k', bubbles: true, cancelable: true, ...mod }),
    )
    expect(events).toEqual([true])
  })
})
