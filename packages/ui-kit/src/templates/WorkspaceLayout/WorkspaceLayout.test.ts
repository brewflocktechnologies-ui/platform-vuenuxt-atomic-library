import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { PWorkspaceLayout } from './index'

describe('PWorkspaceLayout', () => {
  it('puts the page in the main landmark, beside the sidebar and under the top bar', () => {
    const w = mount(PWorkspaceLayout, {
      slots: { sidebar: '<aside>Nav</aside>', topbar: '<header>Bar</header>', default: 'Page' },
    })
    expect(w.get('main').attributes('id')).toBe('main-content')
    expect(w.get('main').text()).toBe('Page')
    expect(w.get('aside').text()).toBe('Nav')
    expect(w.classes().join(' ')).toContain('grid-cols-[248px')
  })

  it('folds the sidebar column', async () => {
    const w = mount(PWorkspaceLayout, {
      props: { collapsed: true },
      slots: { sidebar: '<aside />' },
    })
    expect(w.classes().join(' ')).toContain('grid-cols-[74px')
  })

  it('gives the page the full width without a sidebar', () => {
    const w = mount(PWorkspaceLayout, { slots: { default: 'Page' } })
    expect(w.classes()).toContain('grid-cols-[minmax(0,1fr)]')
  })
})
