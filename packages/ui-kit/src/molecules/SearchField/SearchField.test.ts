import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import UApp from '@nuxt/ui/components/App.vue'
import { PSearchField } from './index'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

const render = (props: Record<string, unknown> = {}) => {
  const events: Record<string, unknown[]> = {}
  const record = (name: string) => (value?: unknown) => (events[name] ??= []).push(value)
  const wrapper = mount(
    {
      components: { UApp, PSearchField },
      setup: () => ({ props, record }),
      template:
        '<UApp><PSearchField v-bind="props" @update:modelValue="record(\'input\')($event)" @search="record(\'search\')($event)" @clear="record(\'clear\')()" /></UApp>',
    },
    { attachTo: document.body },
  )
  return { wrapper, events }
}

describe('PSearchField', () => {
  it('is a search landmark with an accessible name and the default placeholder', () => {
    const { wrapper } = render()
    expect(wrapper.find('[role="search"]').exists()).toBe(true)
    const input = wrapper.get('input')
    expect(input.attributes('aria-label')).toBe('Search')
    expect(input.attributes('placeholder')).toBe('Search conversations')
  })

  it('emits the typed text at once and the search after the debounce', async () => {
    const { wrapper, events } = render({ debounce: 300 })
    await wrapper.get('input').setValue('refund')
    expect(events.input).toEqual(['refund'])
    expect(events.search).toBeUndefined()
    await vi.advanceTimersByTimeAsync(299)
    expect(events.search).toBeUndefined()
    await vi.advanceTimersByTimeAsync(2)
    expect(events.search).toEqual(['refund'])
  })

  it('sends only the last text when typing quickly', async () => {
    const { wrapper, events } = render()
    const input = wrapper.get('input')
    await input.setValue('r')
    await input.setValue('re')
    await input.setValue('ref')
    await vi.advanceTimersByTimeAsync(300)
    expect(events.search).toEqual(['ref'])
  })

  it('shows the hint key when empty, and a clear button with a name when it has text', () => {
    const empty = render()
    expect(empty.wrapper.find('kbd').text()).toBe('/')
    expect(empty.wrapper.find('button').exists()).toBe(false)
    const filled = render({ modelValue: 'refund' })
    expect(filled.wrapper.find('kbd').exists()).toBe(false)
    expect(filled.wrapper.get('button').attributes('aria-label')).toBe('Clear search')
  })

  it('clears at once, without waiting for the debounce, and tells the parent', async () => {
    const { wrapper, events } = render({ modelValue: 'refund' })
    await wrapper.get('button').trigger('click')
    expect(events.input).toEqual([''])
    expect(events.search).toEqual([''])
    expect(events.clear).toHaveLength(1)
  })

  it('focuses from anywhere with the hint key, but not while typing in another field', async () => {
    const { wrapper } = render()
    const other = document.createElement('input')
    document.body.appendChild(other)
    other.focus()
    other.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true }))
    expect(document.activeElement).toBe(other)
    other.blur()
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true }))
    expect(document.activeElement).toBe(wrapper.get('input').element)
    other.remove()
  })
})
