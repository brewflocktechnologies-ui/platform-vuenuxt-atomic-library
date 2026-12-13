import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { PReplyBox } from './index'

const setup = () => {
  const w = mount(PReplyBox, { props: { recipient: 'Sarah' } })
  return { w, box: w.get('textarea'), sent: () => w.emitted('send') }
}

describe('PReplyBox', () => {
  it('is named after who the reply goes to', () => {
    const { box, w } = setup()
    expect(box.attributes('aria-label')).toBe('Reply to Sarah')
    expect(w.get('button').text()).toBe('Send reply')
  })

  it('sends on Enter, trimmed, and empties the box', async () => {
    const { box, sent } = setup()
    await box.setValue('  Hello there ')
    await box.trigger('keydown', { key: 'Enter' })
    expect(sent()).toEqual([['Hello there']])
    expect(box.element.value).toBe('')
  })

  it('leaves Shift + Enter for a new line', async () => {
    const { box, sent } = setup()
    await box.setValue('Hello')
    await box.trigger('keydown', { key: 'Enter', shiftKey: true })
    expect(sent()).toBeUndefined()
    expect(box.element.value).toBe('Hello')
  })

  it('does not send while a word is being composed, or when empty', async () => {
    const { box, sent } = setup()
    await box.setValue('こんにちは')
    await box.trigger('keydown', { key: 'Enter', isComposing: true })
    await box.setValue('   ')
    await box.trigger('keydown', { key: 'Enter' })
    expect(sent()).toBeUndefined()
  })
})
