import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { PTopBar } from './index'

describe('PTopBar', () => {
  it('shows where you are, with the start and action slots', () => {
    const w = mount(PTopBar, {
      props: { crumbs: [{ label: 'Workspace' }, { label: 'Inbox' }] },
      slots: { start: '<button>Menu</button>', actions: '<button>Help</button>' },
    })
    expect(w.get('header').text()).toContain('Workspace')
    expect(w.findAll('[data-slot="linkLabel"]').map((c) => c.text())).toEqual([
      'Workspace',
      'Inbox',
    ])
    expect(w.findAll('button').map((b) => b.text())).toEqual(['Menu', 'Help'])
  })
})
