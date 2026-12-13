import { describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { PNavDrawer } from './index'

describe('PNavDrawer', () => {
  it('opens a named dialog holding its content', async () => {
    const w = mount(PNavDrawer, {
      props: { title: 'Menu' },
      slots: { default: '<nav>Pages</nav>' },
      attachTo: document.body,
    })
    const button = w.get('button')
    expect(button.attributes('aria-label')).toBe('Open menu')
    expect(document.querySelector('[data-part="nav-drawer"]')).toBeNull()
    await button.trigger('click')
    await flushPromises()
    expect(w.emitted('update:open')).toEqual([[true]])
    const dialog = document.querySelector('[role="dialog"]')!
    expect(dialog.textContent).toContain('Menu')
    expect(dialog.querySelector('nav')?.textContent).toBe('Pages')
    // A drawer, not a full-width sheet.
    expect(dialog.className).toContain('max-w-[264px]')
  })
})
