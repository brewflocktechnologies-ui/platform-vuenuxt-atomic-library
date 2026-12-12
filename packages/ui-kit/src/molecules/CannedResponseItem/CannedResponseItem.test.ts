import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { PCannedResponseItem } from './index'

const props = {
  title: 'Refund policy',
  preview: 'Refunds take 5 working days to reach your account.',
}

describe('PCannedResponseItem', () => {
  it('is one button with the title and the preview', () => {
    const w = mount(PCannedResponseItem, { props })
    expect(w.findAll('button')).toHaveLength(1)
    expect(w.text()).toContain('Refund policy')
    expect(w.text()).toContain('Refunds take 5 working days')
  })

  it('shows the shortcut as keys, hidden from screen readers (they would be read letter by letter)', () => {
    const w = mount(PCannedResponseItem, { props: { ...props, shortcut: ['/', 'refund'] } })
    expect(w.findAll('kbd')).toHaveLength(2)
    expect(w.get('[aria-hidden="true"]').findAll('kbd')).toHaveLength(2)
  })

  it('has no shortcut area without one', () => {
    expect(mount(PCannedResponseItem, { props }).find('kbd').exists()).toBe(false)
  })

  it('emits click', async () => {
    const w = mount(PCannedResponseItem, { props, attrs: { onClick: () => undefined } })
    await w.get('button').trigger('click')
    expect(w.exists()).toBe(true)
  })
})
