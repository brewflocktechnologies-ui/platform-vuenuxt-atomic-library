import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import UApp from '@nuxt/ui/components/App.vue'
import { PContactPanel } from './index'

const contact = {
  id: '1',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  phone: '+44 20 7946 0000',
  attributes: { Plan: 'Pro', Country: 'UK' },
}

const render = (props: Record<string, unknown> = {}, slots: Record<string, string> = {}) =>
  mount(
    {
      components: { UApp, PContactPanel },
      setup: () => ({ props }),
      template: `<UApp><PContactPanel v-bind="props">${Object.entries(slots)
        .map(([n, h]) => `<template #${n}>${h}</template>`)
        .join('')}</PContactPanel></UApp>`,
    },
    { attachTo: document.body },
  )

describe('PContactPanel', () => {
  it('is a named section with the contact and the facts we know', () => {
    const w = render({ contact })
    expect(w.get('section').attributes('aria-label')).toBe('Contact')
    expect(w.get('h2').text()).toBe('Ada Lovelace')
    const text = w.text()
    for (const fact of ['ada@example.com', '+44 20 7946 0000', 'Pro', 'UK'])
      expect(text).toContain(fact)
  })

  it('has Details, History and Notes as real tabs', () => {
    const w = render({ contact })
    const tabs = w.findAll('[role="tab"]')
    expect(tabs.map((t) => t.text())).toEqual(['Details', 'History', 'Notes'])
    expect(w.find('[role="tablist"]').exists()).toBe(true)
  })

  it('shows only the facts it has', () => {
    const w = render({ contact: { id: '2', name: 'Grace Hopper' } })
    expect(w.text()).not.toContain('Email')
  })

  it('lets the app fill the tabs', async () => {
    const w = render({ contact }, { history: '<p>Two earlier conversations</p>' })
    await w.findAll('[role="tab"]')[1]!.trigger('mousedown')
    await w.findAll('[role="tab"]')[1]!.trigger('click')
    expect(w.html()).toContain('Two earlier conversations')
  })

  it('shows loading, empty and error states', async () => {
    const loading = render({ state: 'loading' })
    expect(loading.find('[aria-busy="true"]').exists()).toBe(true)
    expect(loading.get('[role="status"]').text()).toContain('Loading contact')
    expect(render({}).text()).toContain('Select a conversation')
    const error = render({ state: 'error' })
    expect(error.text()).toContain('Something went wrong')
    expect(error.get('button').text()).toBe('Try again')
  })
})
