import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { PInboxFilters } from './index'

const groups = [
  { rows: [{ id: 'open', label: 'All open', count: 3, strong: true }] },
  { label: 'CHANNELS', rows: [{ id: 'web', label: 'Web chat', count: 2 }] },
]

describe('PInboxFilters', () => {
  it('names each group and shows the counts', () => {
    const w = mount(PInboxFilters, { props: { groups, modelValue: 'open', heading: 'Inbox' } })
    expect(w.get('h1').text()).toBe('Inbox')
    expect(w.findAll('[role="group"]').map((g) => g.attributes('aria-label'))).toEqual([
      'Conversations',
      'CHANNELS',
    ])
    expect(w.get('strong').text()).toBe('3')
  })

  it('presses the chosen filter and reports a new choice', async () => {
    const w = mount(PInboxFilters, { props: { groups, modelValue: 'open' } })
    const [open, web] = w.findAll('button')
    expect(open!.attributes('aria-pressed')).toBe('true')
    await web!.trigger('click')
    expect(w.emitted('update:modelValue')).toEqual([['web']])
    expect(w.find('h1').exists()).toBe(false)
  })
})
