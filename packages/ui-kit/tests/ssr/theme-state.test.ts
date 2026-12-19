// Runs in plain Node (vitest.ssr.config.ts): no document and no window.
import { createSSRApp, h, inject } from 'vue'
import { createRouter, createMemoryHistory } from 'vue-router'
import ui from '@nuxt/ui/vue-plugin'
import UApp from '@nuxt/ui/components/App.vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it, vi } from 'vitest'
import bloom from '../../../theme-engine/tests/__golden__/bloom.artifact.json'
import northstar from '../../../theme-engine/tests/__golden__/northstar.artifact.json'
import { PlatformUI } from '../../src/plugin'
import { PThemeProvider } from '../../src/organisms/ThemeProvider'
import { createThemeState, themeStateKey, useTheme } from '../../src/theme'
import { useNow } from '../../src/composables/useNow'
import { PTimestamp } from '../../src/atoms/Timestamp'
import { PSlaTimer } from '../../src/molecules/SlaTimer'
import { PThemeToggle } from '../../src/molecules/ThemeToggle'
import { applyDensity } from '../../src/theme/useDensity'
import { applyTenantTheme, clearTenantTheme } from '../../src/theme/useTenantTheme'

// No document and no window in this file: it checks that nothing the kit loads needs one on a server.
describe('the environment', () => {
  it('has no browser globals', () => {
    expect(typeof document).toBe('undefined')
    expect(typeof window).toBe('undefined')
  })
})

describe('theme state is per app', () => {
  const read = (app: ReturnType<typeof createSSRApp>) => {
    let state: ReturnType<typeof useTheme> | undefined
    app.runWithContext(() => {
      state = useTheme()
    })
    return state!
  }
  const make = (theme?: Parameters<typeof createThemeState>[0]) => {
    const app = createSSRApp({ render: () => h('div') })
    app.use(PlatformUI, { theme })
    return app
  }

  it('two apps do not share the theme, the mode or the density', () => {
    const a = read(make({ artifact: bloom, mode: 'dark', density: 'compact' }))
    const b = read(make({ artifact: northstar, mode: 'light' }))
    expect(a.artifact.value?.tenantId).toBe('bloom')
    expect(b.artifact.value?.tenantId).toBe('northstar')
    expect(a.mode.value).toBe('dark')
    expect(b.mode.value).toBe('light')
    expect(a.density.value).toBe('compact')
    expect(b.density.value).toBe('comfortable')
    a.density.value = 'comfortable'
    a.primary.value = 'indigo'
    expect(b.primary.value).toBeNull()
  })

  it('starts empty when the app gives no theme', () => {
    const s = read(make())
    expect(s.artifact.value).toBeNull()
    expect(s.mode.value).toBeNull()
    expect(s.density.value).toBe('comfortable')
  })

  it('takes the density from the artefact when none is given', () => {
    expect(createThemeState({ artifact: { ...bloom, density: 'compact' } }).density.value).toBe(
      'compact',
    )
  })

  it('says what to do when PlatformUI is not installed', () => {
    const app = createSSRApp({ render: () => h('div') })
    expect(() => app.runWithContext(() => useTheme())).toThrow(/Install PlatformUI first/)
    expect(app.runWithContext(() => inject(themeStateKey, null))).toBeNull()
  })
})

describe('server rendering', () => {
  const render = (props: Record<string, unknown>, nested?: Record<string, unknown>) => {
    const inner = nested ? h(PThemeProvider, nested, () => 'inner content') : h('span', 'inside')
    const app = createSSRApp({ render: () => h(PThemeProvider, props, () => inner) })
    app.use(PlatformUI)
    return renderToString(app)
  }

  it('renders a scope with its attributes and variables, and needs no document or window', async () => {
    const html = await render({ artifact: bloom, mode: 'dark', id: 'bloom-scope' })
    expect(html).toContain('data-theme-scope="bloom-scope"')
    expect(html).toContain('id="theme-scope-bloom-scope"')
    expect(html).toContain(`data-theme-revision="${bloom.revision}"`)
    expect(html).toMatch(/class="dark bg-default text-default font-sans"/)
    expect(html).toContain('data-density="comfortable"')
    expect(html).toContain('--ui-color-primary-500:oklch(')
    expect(html).toContain('--ui-primary:var(--ui-color-primary-400)')
    expect(html).not.toContain('--ui-primary:var(--ui-color-primary-600)')
    expect(html).toContain('<span>inside</span>')
  })

  it('uses the light variables for a light scope', async () => {
    const html = await render({
      artifact: bloom,
      mode: 'light',
      id: 'bloom-scope',
      density: 'compact',
    })
    expect(html).toContain('--ui-primary:var(--ui-color-primary-600)')
    expect(html).toContain('data-density="compact"')
  })

  it("renders an element of the caller's choice", async () => {
    expect(
      await render({ artifact: bloom, mode: 'light', id: 'bloom-scope', as: 'section' }),
    ).toMatch(/^<section /)
  })

  it('renders a nested scope with its own variables inside the outer one', async () => {
    const html = await render(
      { artifact: bloom, mode: 'light', id: 'outer-scope' },
      { artifact: northstar, mode: 'dark', id: 'inner-scope' },
    )
    expect(html).toContain('data-theme-scope="outer-scope"')
    expect(html).toContain('data-theme-scope="inner-scope"')
    expect(html.indexOf('inner-scope')).toBeGreaterThan(html.indexOf('outer-scope'))
    expect(html).toContain('inner content')
  })

  it('shows a plain message, and no content, for a theme it cannot use', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const html = await render({ artifact: { tenantId: 'x' }, mode: 'light', id: 'bloom-scope' })
    expect(html).toContain('role="alert"')
    expect(html).toContain('This theme cannot be shown: its revision is not 16 hex characters.')
    expect(html).not.toContain('inside')
    expect(html).not.toContain('data-theme-revision')
    expect(spy).toHaveBeenCalled()
    spy.mockRestore()
  })

  it('refuses a bad id and a bad mode', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    expect(await render({ artifact: bloom, mode: 'light', id: 'Bad Id' })).toContain(
      'its id is not',
    )
    expect(await render({ artifact: bloom, mode: 'auto', id: 'bloom-scope' })).toContain(
      'its mode is not light or dark',
    )
    spy.mockRestore()
  })

  it('leaves out a variable that is not one the engine writes, instead of putting it in the page', async () => {
    const evil = {
      ...bloom,
      vars: {
        ...bloom.vars,
        shared: {
          ...bloom.vars.shared,
          '--ui-evil': 'red; background: url(https://evil.example/x)',
          'background-image': 'url(https://evil.example/x)',
        },
      },
    }
    const html = await render({ artifact: evil, mode: 'light', id: 'bloom-scope' })
    expect(html).not.toContain('evil')
    expect(html).toContain('--ui-color-primary-500')
  })
})

describe('the clock and the old functions on a server', () => {
  it('useNow gives the time once and starts no timer', () => {
    const timer = vi.spyOn(globalThis, 'setInterval')
    const t = useNow(1000)
    expect(typeof t.value).toBe('number')
    expect(Math.abs(t.value - Date.now())).toBeLessThan(1000)
    expect(timer).not.toHaveBeenCalled()
    timer.mockRestore()
  })

  it('useNow does not share a value between two calls', () => {
    expect(useNow(1000)).not.toBe(useNow(1000))
  })

  it('applyDensity and the old tenant functions do nothing, and do not throw', () => {
    expect(() => applyDensity('compact')).not.toThrow()
    expect(applyTenantTheme({ primary: 'indigo' }).ok).toBe(true)
    expect(() => clearTenantTheme()).not.toThrow()
  })
})

describe('components that read the theme or the clock render on a server', () => {
  const html = (component: object, props: Record<string, unknown>) => {
    // Nuxt UI's own app wrapper, as an app has it: tooltips need its provider.
    const app = createSSRApp({ render: () => h(UApp, null, () => h(component, props)) })
    app
      .use(createRouter({ history: createMemoryHistory(), routes: [] }))
      .use(ui)
      .use(PlatformUI)
    return renderToString(app)
  }

  it('PTimestamp, relative and absolute', async () => {
    const at = new Date(Date.now() - 5 * 60_000).toISOString()
    expect(await html(PTimestamp, { value: at, format: 'relative' })).toContain('<time')
    expect(await html(PTimestamp, { value: at })).toContain('<time')
  })

  it('PSlaTimer', async () => {
    const due = new Date(Date.now() + 10 * 60_000).toISOString()
    expect(await html(PSlaTimer, { dueAt: due })).toContain('left')
  })

  it('PThemeToggle', async () => {
    expect(await html(PThemeToggle, {})).toContain('button')
  })
})
