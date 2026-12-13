import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import UApp from '@nuxt/ui/components/App.vue'
import { PSideNav } from './index'

const props = {
  brand: { mark: 'B', name: 'Brewflock' },
  label: 'Workspace',
  sectionLabel: 'PAGES',
  items: [
    { label: 'AI agents', to: '/agents', glyph: 'chat' as const, active: true },
    { label: 'Inbox', to: '/inbox', glyph: 'mail' as const },
  ],
}

// Folded links show tooltips, which need the app wrapper.
const render = (extra: Record<string, unknown> = {}, footer = '') =>
  mount(
    {
      components: { UApp, PSideNav },
      data: () => ({ bound: { ...props, ...extra } as Record<string, unknown> }),
      template: `<UApp><PSideNav v-bind="bound">${footer ? `<template #footer>${footer}</template>` : ''}</PSideNav></UApp>`,
    },
    { attachTo: document.body },
  )
const nav = (w: ReturnType<typeof render>) => w.findComponent(PSideNav)

describe('PSideNav', () => {
  it('is a sidebar landmark with a named navigation of links', () => {
    const w = render({}, '<p>Account</p>')
    expect(w.get('aside').attributes('aria-label')).toBe('Sidebar')
    expect(w.get('nav').attributes('aria-label')).toBe('Workspace')
    expect(w.findAll('a').map((a) => a.text())).toEqual(['AI agents', 'Inbox'])
    expect(w.text()).toContain('Account')
  })

  it('asks to fold, and names the folded links', async () => {
    const w = render()
    const toggle = () => w.get('[aria-label="Toggle sidebar"]')
    expect(toggle().attributes('aria-expanded')).toBe('true')
    await toggle().trigger('click')
    expect(nav(w).emitted('toggle')).toHaveLength(1)
    await w.setData({ bound: { ...props, collapsed: true } })
    expect(toggle().attributes('aria-expanded')).toBe('false')
    expect(w.find('a[aria-label="Inbox"]').exists()).toBe(true)
  })

  it('closes, rather than folds, inside a drawer', async () => {
    const w = render({ drawer: true })
    expect(w.find('[aria-label="Toggle sidebar"]').exists()).toBe(false)
    await w.get('[aria-label="Close menu"]').trigger('click')
    expect(nav(w).emitted('close')).toHaveLength(1)
  })

  it('says which page was chosen', async () => {
    const w = render()
    await w.findAll('a')[1]!.trigger('click')
    expect(nav(w).emitted('select')?.[0]?.[0]).toMatchObject({ to: '/inbox' })
  })
})
