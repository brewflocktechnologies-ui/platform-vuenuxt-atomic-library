import { describe, expect, it } from 'vitest'
import { reactive } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import UApp from '@nuxt/ui/components/App.vue'
import type { CannedResponse } from '../../types'
import { PComposer } from './index'

const canned: CannedResponse[] = [
  {
    id: '1',
    title: 'Refund policy',
    text: 'Refunds take 5 working days.',
    shortcut: ['/', 'refund'],
  },
  {
    id: '2',
    title: 'Shipping times',
    text: 'Orders ship within 2 days.',
    shortcut: ['/', 'shipping'],
  },
]

function render(initial: Record<string, unknown> = {}) {
  const props = reactive<Record<string, unknown>>({ modelValue: '', mode: 'reply', ...initial })
  const events: Array<[string, unknown]> = []
  const log = (name: string) => (value?: unknown) => {
    events.push([name, value])
    // v-model, as a parent would wire it
    if (name === 'text') props.modelValue = value
    if (name === 'mode') props.mode = value
  }
  const wrapper = mount(
    {
      components: { UApp, PComposer },
      setup: () => ({ props, log }),
      template:
        '<UApp><PComposer v-bind="props" @update:modelValue="log(\'text\')($event)" @update:mode="log(\'mode\')($event)" @send="log(\'send\')($event)" @takeOver="log(\'takeOver\')()" @claim="log(\'claim\')()" @attach="log(\'attach\')($event)" @removeAttachment="log(\'remove\')($event)" /></UApp>',
    },
    { attachTo: document.body },
  )
  return { wrapper, props, events }
}

const key = (target: Element, init: KeyboardEventInit) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }))

describe('PComposer owner states', () => {
  it.each([
    ['ai', 'AI is handling this conversation.', 'Take over'],
    ['queue', 'This conversation is waiting for an agent.', 'Claim'],
    ['teammate', 'is handling this conversation.', 'Take over'],
  ])(
    'when %s has the conversation it says so and offers a way in, with no text box',
    (owner, text, button) => {
      const { wrapper } = render({ owner, ownerName: 'Grace H.' })
      expect(wrapper.text()).toContain(text)
      expect(wrapper.get('button').text()).toBe(button)
      expect(wrapper.find('textarea').exists()).toBe(false)
    },
  )

  it('emits takeOver and claim', async () => {
    const takeOver = render({ owner: 'ai' })
    await takeOver.wrapper.get('button').trigger('click')
    expect(takeOver.events).toContainEqual(['takeOver', undefined])
    const claim = render({ owner: 'queue' })
    await claim.wrapper.get('button').trigger('click')
    expect(claim.events).toContainEqual(['claim', undefined])
  })
})

describe('PComposer reply and private note', () => {
  it('makes a note unmissable: a label, a lock, a different surface and a different button', async () => {
    const { wrapper, props } = render()
    expect(wrapper.get('[data-mode]').attributes('data-mode')).toBe('reply')
    expect(wrapper.text()).toContain('Send')
    expect(wrapper.text()).not.toContain('Only your team can see this note.')
    props.mode = 'note'
    await flushPromises()
    const box = wrapper.get('[data-mode]')
    expect(box.attributes('data-mode')).toBe('note')
    expect(box.classes()).toContain('bg-author-note-bg')
    expect(wrapper.text()).toContain('Only your team can see this note.')
    expect(wrapper.text()).toContain('Add note')
    expect(wrapper.get('textarea').attributes('aria-label')).toBe('Private note')
  })

  it('switches mode with two buttons that say which is on', async () => {
    const { wrapper, events } = render()
    const [reply, note] = wrapper.get('[role="group"]').findAll('button')
    expect(reply!.attributes('aria-pressed')).toBe('true')
    expect(note!.attributes('aria-pressed')).toBe('false')
    await note!.trigger('click')
    expect(events).toContainEqual(['mode', 'note'])
  })
})

describe('PComposer sending', () => {
  it('cannot send an empty message', () => {
    const { wrapper } = render()
    expect(wrapper.findAll('button').at(-1)!.attributes('disabled')).toBeDefined()
  })

  it('sends on Enter, trimmed, with the mode and the attachments', async () => {
    const { wrapper, events } = render({
      modelValue: '  Hello  ',
      attachments: [{ id: 'a', name: 'a.png' }],
    })
    key(wrapper.get('textarea').element, { key: 'Enter' })
    expect(events).toContainEqual([
      'send',
      { text: 'Hello', mode: 'reply', attachments: [{ id: 'a', name: 'a.png' }] },
    ])
  })

  it('inserts a new line on Shift+Enter and does not send', () => {
    const { wrapper, events } = render({ modelValue: 'Hello' })
    key(wrapper.get('textarea').element, { key: 'Enter', shiftKey: true })
    expect(events.filter(([n]) => n === 'send')).toHaveLength(0)
  })

  it('never sends while an input method is composing', () => {
    const { wrapper, events } = render({ modelValue: 'こん' })
    key(wrapper.get('textarea').element, { key: 'Enter', isComposing: true })
    expect(events.filter(([n]) => n === 'send')).toHaveLength(0)
  })

  it('sends with the button, and a note is sent as a note', async () => {
    const { wrapper, events } = render({ modelValue: 'VIP', mode: 'note' })
    await wrapper.findAll('button').at(-1)!.trigger('click')
    expect(events).toContainEqual(['send', { text: 'VIP', mode: 'note', attachments: [] }])
  })

  it('cannot send while sending', () => {
    const { wrapper } = render({ modelValue: 'Hello', sending: true })
    expect(wrapper.findAll('button').at(-1)!.attributes('disabled')).toBeDefined()
  })
})

describe('PComposer saved replies', () => {
  it('opens a listbox of saved replies when the text starts with a slash, and filters it', async () => {
    const { wrapper, props } = render({ canned })
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
    props.modelValue = '/'
    await flushPromises()
    expect(wrapper.findAll('[role="option"]')).toHaveLength(2)
    expect(wrapper.get('textarea').attributes('aria-expanded')).toBe('true')
    props.modelValue = '/ship'
    await flushPromises()
    expect(wrapper.findAll('[role="option"]')).toHaveLength(1)
    expect(wrapper.get('[role="option"]').text()).toContain('Shipping times')
  })

  it('moves with the arrows and inserts the reply on Enter, without sending', async () => {
    const { wrapper, props, events } = render({ canned, modelValue: '/' })
    await flushPromises()
    const area = wrapper.get('textarea').element
    key(area, { key: 'ArrowDown' })
    await flushPromises()
    expect(wrapper.get('textarea').attributes('aria-activedescendant')).toContain('-canned-2')
    key(area, { key: 'Enter' })
    await flushPromises()
    expect(props.modelValue).toBe('Orders ship within 2 days.')
    expect(events.filter(([n]) => n === 'send')).toHaveLength(0)
  })

  it('inserts on click, and closes on Escape', async () => {
    const { wrapper, props } = render({ canned, modelValue: '/' })
    await flushPromises()
    key(wrapper.get('textarea').element, { key: 'Escape' })
    await flushPromises()
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
    props.modelValue = '/r'
    await flushPromises()
    await wrapper.get('[role="option"]').trigger('click')
    expect(props.modelValue).toBe('Refunds take 5 working days.')
  })

  it('does not open in a private note', async () => {
    const { wrapper } = render({ canned, modelValue: '/', mode: 'note' })
    await flushPromises()
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
  })
})

describe('PComposer attachments', () => {
  it('lists attachments, each with a way to remove it', async () => {
    const { wrapper, events } = render({
      attachments: [{ id: 'a', name: 'receipt.pdf', bytes: 2048 }],
    })
    expect(wrapper.text()).toContain('receipt.pdf')
    await wrapper.get('li button').trigger('click')
    expect(events).toContainEqual(['remove', 'a'])
  })

  it('has an attach button with a name that opens the file picker, and emits the chosen files', async () => {
    const { wrapper, events } = render()
    expect(wrapper.find('[aria-label="Attach a file"]').exists()).toBe(true)
    const input = wrapper.get('input[type="file"]')
    const file = new File(['x'], 'a.txt', { type: 'text/plain' })
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
    await input.trigger('change')
    expect(events).toContainEqual(['attach', [file]])
  })
})
