import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import bloomJson from '../../../../theme-engine/tests/__golden__/bloom.artifact.json'
import northstarJson from '../../../../theme-engine/tests/__golden__/northstar.artifact.json'
import type { ThemeArtifactLike } from '../../theme'
import { PlatformUI } from '../../plugin'
import { useThemeScope } from '../../theme'
import { PThemeProvider } from './index'

const bloom = bloomJson as unknown as ThemeArtifactLike
const northstar = northstarJson as unknown as ThemeArtifactLike

const opts = { global: { plugins: [PlatformUI] } }
const scope = (wrapper: ReturnType<typeof mount>) => wrapper.get('[data-theme-scope]')

describe('PThemeProvider', () => {
  it('writes the scope attributes, the mode class and the variables on its own element', () => {
    const w = mount(PThemeProvider, {
      ...opts,
      props: { artifact: bloom, mode: 'dark', id: 'bloom-scope' },
      slots: { default: '<button>Send</button>' },
    })
    const el = scope(w).element as HTMLElement
    expect(el.dataset.themeScope).toBe('bloom-scope')
    expect(el.id).toBe('theme-scope-bloom-scope')
    expect(el.classList.contains('dark')).toBe(true)
    expect(el.classList.contains('light')).toBe(false)
    expect(el.dataset.density).toBe('comfortable')
    expect(el.style.getPropertyValue('--ui-color-primary-500')).toBe(
      bloom.vars.shared['--ui-color-primary-500'],
    )
    expect(el.style.getPropertyValue('--ui-primary')).toBe('var(--ui-color-primary-400)')
    expect(el.textContent).toContain('Send')
  })

  it('changes the variables and the class when the mode changes', async () => {
    const w = mount(PThemeProvider, {
      ...opts,
      props: { artifact: bloom, mode: 'light', id: 'bloom-scope' },
    })
    const el = scope(w).element as HTMLElement
    expect(el.style.getPropertyValue('--ui-primary')).toBe('var(--ui-color-primary-600)')
    await w.setProps({ mode: 'dark' })
    expect(el.classList.contains('dark')).toBe(true)
    expect(el.style.getPropertyValue('--ui-primary')).toBe('var(--ui-color-primary-400)')
  })

  it('does not write anything outside its own element', () => {
    const before = document.documentElement.outerHTML
    mount(PThemeProvider, {
      ...opts,
      props: { artifact: bloom, mode: 'dark', id: 'bloom-scope', density: 'compact' },
    })
    expect(document.documentElement.getAttribute('style')).toBeNull()
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(document.documentElement.dataset.density).toBeUndefined()
    expect(document.documentElement.outerHTML.startsWith(before.slice(0, 6))).toBe(true)
  })

  it('tells what is inside about its artefact, mode and density', async () => {
    let seen: ReturnType<typeof useThemeScope> = null
    const Probe = defineComponent({
      setup() {
        seen = useThemeScope()
        return () => h('i')
      },
    })
    const w = mount(PThemeProvider, {
      ...opts,
      props: { artifact: northstar, mode: 'dark', id: 'north-scope', density: 'compact' },
      slots: { default: () => h(Probe) },
    })
    expect(seen).toMatchObject({ id: 'north-scope', mode: 'dark', density: 'compact' })
    expect(seen!.artifact.tenantId).toBe('northstar')
    await w.setProps({ mode: 'light' })
    expect(seen!.mode).toBe('light')
  })

  it('lets a nested provider override its parent, and renders only one app host', () => {
    const w = mount(PThemeProvider, {
      ...opts,
      props: { artifact: bloom, mode: 'light', id: 'outer-scope' },
      slots: {
        default: () =>
          h(
            PThemeProvider,
            { artifact: northstar, mode: 'dark', id: 'inner-scope' },
            { default: () => h('b', 'inner') },
          ),
      },
    })
    const scopes = w.findAll('[data-theme-scope]')
    expect(scopes.map((s) => s.attributes('data-theme-scope'))).toEqual([
      'outer-scope',
      'inner-scope',
    ])
    expect(scopes[1]!.classes()).toContain('dark')
    expect(scopes[1]!.attributes('data-theme-revision')).toBe(northstar.revision)
  })

  it('shows a plain error and no content for an artefact it cannot use', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const w = mount(PThemeProvider, {
      ...opts,
      props: { artifact: { tenantId: 'x' } as never, mode: 'light', id: 'bloom-scope' },
      slots: { default: '<button>Send</button>' },
    })
    expect(w.get('[role="alert"]').text()).toMatch(/^This theme cannot be shown: /)
    expect(w.find('button').exists()).toBe(false)
    expect(spy).toHaveBeenCalledTimes(1)
    spy.mockRestore()
  })

  it('has an element and an id of its own for the overlay target', () => {
    const w = mount(PThemeProvider, {
      ...opts,
      props: { artifact: bloom, mode: 'light', id: 'bloom-scope', as: 'section' },
      attachTo: document.body,
    })
    expect(w.element.tagName).toBe('SECTION')
    expect(document.querySelector('#theme-scope-bloom-scope')).toBe(w.element)
    w.unmount()
  })
})
