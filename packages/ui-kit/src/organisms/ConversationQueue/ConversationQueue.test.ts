import { describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { PConversationQueue } from './index'

const items = [
  { id: 'a', to: '/a', name: 'Sarah', age: '2m', preview: 'Help', status: 'AI answering' },
  {
    id: 'b',
    to: '/b',
    name: 'David',
    age: '8m',
    preview: 'Invoice',
    status: 'Waiting',
    tone: 'warning' as const,
  },
]
const props = { title: 'All open', count: 2, items, selectedId: 'b', emptyText: 'Nothing here' }

describe('PConversationQueue', () => {
  it('lists links with the state written out, and marks the open one', () => {
    const w = mount(PConversationQueue, { props })
    expect(w.get('h2').text()).toBe('All open (2)')
    const links = w.findAll('li a')
    expect(links.map((a) => a.attributes('href'))).toEqual(['/a', '/b'])
    expect(links[1]!.attributes('aria-current')).toBe('true')
    expect(links[1]!.text()).toContain('Waiting')
    expect(w.get('ul').attributes('aria-label')).toBe('Conversations')
  })

  it('reports searching and the sort order', async () => {
    const w = mount(PConversationQueue, { props })
    await w.get('input[aria-label="Search customers"]').setValue('sar')
    expect(w.emitted('update:search')).toEqual([['sar']])
    await w.get('button').trigger('click')
    expect(w.emitted('update:sort')).toEqual([['oldest']])
    expect(w.get('button').text()).toContain('Change sort order')
  })

  it('says why nothing is listed', () => {
    const w = mount(PConversationQueue, { props: { ...props, items: [] } })
    expect(w.text()).toContain('Nothing here')
    expect(w.find('ul').exists()).toBe(false)
  })

  it('offers the filters in a panel that can be closed from inside', async () => {
    const w = mount(PConversationQueue, {
      props: { ...props, heading: 'Inbox' },
      slots: {
        filters: `<template #filters="{ close }"><button class="pick" @click="close">Pick</button></template>`,
      },
      attachTo: document.body,
    })
    expect(w.get('h1').text()).toBe('Inbox')
    await w
      .findAll('button')
      .find((b) => b.text() === 'Filters')!
      .trigger('click')
    await flushPromises()
    document.querySelector<HTMLButtonElement>('.pick')!.click()
    await flushPromises()
    expect(document.querySelector('.pick')).toBeNull()
  })
})
