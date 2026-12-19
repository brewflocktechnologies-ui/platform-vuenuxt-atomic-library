import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, h, nextTick, ref } from 'vue'
import { PlatformUI } from '../src/plugin'
import {
  FAVICON_LIMITS,
  LOGO_LIMITS,
  STORAGE_KEYS,
  applyDensity,
  applyFavicon,
  applyTenantTheme,
  clearTenantTheme,
  createThemeState,
  themeStateKey,
  readCachedTheme,
  themeBootstrapScript,
  useDensity,
  useTenantTheme,
  useTheme,
  useThemeMode,
  validateBrandingFile,
} from '../src'
import { platformThemeBootstrap } from '../src/vite'

const root = document.documentElement
const primary500 = () => root.style.getPropertyValue('--ui-color-primary-500')

beforeEach(() => {
  localStorage.clear()
  root.removeAttribute('style')
  root.removeAttribute('data-density')
  root.classList.remove('dark')
})

describe('tenant theme', () => {
  it('writes the 11 primary shades to :root and caches only colours', () => {
    expect(applyTenantTheme({ primary: 'indigo' }).ok).toBe(true)
    expect(primary500()).toMatch(/^oklch\(/)
    expect(root.style.getPropertyValue('--ui-color-primary-50')).toMatch(/^oklch\(/)
    expect(root.style.getPropertyValue('--ui-color-primary-950')).toMatch(/^oklch\(/)

    const cached = JSON.parse(localStorage.getItem(STORAGE_KEYS.theme) as string)
    expect(Object.keys(cached).sort()).toEqual(['cssVars', 'primary'])
    expect(Object.keys(cached.cssVars)).toHaveLength(11)
  })

  it('rejects an invalid seed without touching the page', () => {
    const r = applyTenantTheme({ primary: 'blue' })
    expect(r.ok).toBe(false)
    expect(primary500()).toBe('')
    expect(localStorage.getItem(STORAGE_KEYS.theme)).toBeNull()
  })

  it('replaces one tenant colour with another', () => {
    applyTenantTheme({ primary: 'indigo' })
    const indigo = primary500()
    applyTenantTheme({ primary: 'orange' })
    expect(primary500()).not.toBe(indigo)
  })

  it('clears the colours and the cache', () => {
    applyTenantTheme({ primary: 'indigo' })
    clearTenantTheme()
    expect(primary500()).toBe('')
    expect(readCachedTheme()).toBeNull()
  })
})

describe('density', () => {
  it('sets data-density on the root and remembers it', () => {
    applyDensity('compact')
    expect(root.dataset.density).toBe('compact')
    expect(localStorage.getItem(STORAGE_KEYS.density)).toBe('compact')
  })

  it('can scope density to a pane without persisting it', () => {
    const pane = document.createElement('div')
    applyDensity('compact', pane, false)
    expect(pane.dataset.density).toBe('compact')
    expect(root.dataset.density).toBeUndefined()
  })
})

describe('pre-paint bootstrap script', () => {
  const run = () => new Function(themeBootstrapScript)()

  it('applies the cached tenant colours, mode and density before the app runs', () => {
    applyTenantTheme({ primary: 'violet' })
    const cachedColour = primary500()
    root.removeAttribute('style')
    localStorage.setItem(STORAGE_KEYS.mode, 'dark')
    localStorage.setItem(STORAGE_KEYS.density, 'compact')

    run()
    expect(primary500()).toBe(cachedColour)
    expect(root.classList.contains('dark')).toBe(true)
    expect(root.dataset.density).toBe('compact')
  })

  it('forces light mode when the agent chose light', () => {
    root.classList.add('dark')
    localStorage.setItem(STORAGE_KEYS.mode, 'light')
    run()
    expect(root.classList.contains('dark')).toBe(false)
  })

  it('does nothing harmful when nothing is cached or the cache is corrupt', () => {
    expect(run).not.toThrow()
    localStorage.setItem(STORAGE_KEYS.theme, '{not json')
    expect(run).not.toThrow()
    expect(primary500()).toBe('')
  })

  it('is injected at the start of <head> by the Vite plugin', () => {
    const plugin = platformThemeBootstrap({ nonce: 'abc' })
    const tags = (plugin.transformIndexHtml as () => Array<Record<string, unknown>>)()
    expect(tags[0]).toMatchObject({
      tag: 'script',
      injectTo: 'head-prepend',
      attrs: { nonce: 'abc' },
    })
    expect(tags[0]?.children).toBe(themeBootstrapScript)
  })
})

describe('branding', () => {
  it('accepts allowed logo formats within the size limit', () => {
    expect(validateBrandingFile({ type: 'image/svg+xml', size: 10_000 }, LOGO_LIMITS).ok).toBe(true)
  })

  it('rejects a wrong format and an oversize file', () => {
    expect(validateBrandingFile({ type: 'image/gif', size: 100 }, LOGO_LIMITS).ok).toBe(false)
    expect(
      validateBrandingFile({ type: 'image/png', size: LOGO_LIMITS.maxBytes + 1 }, LOGO_LIMITS).ok,
    ).toBe(false)
    expect(
      validateBrandingFile(
        { type: 'image/png', size: FAVICON_LIMITS.maxBytes + 1 },
        FAVICON_LIMITS,
        'Favicon',
      ),
    ).toEqual({
      ok: false,
      reason: 'Favicon must be 128 KB or smaller.',
    })
  })

  it('points the tab icon at the tenant favicon', () => {
    applyFavicon('/tenant.png')
    applyFavicon('/tenant-2.png')
    expect(document.querySelectorAll('link[rel~="icon"]')).toHaveLength(1)
    expect(document.querySelector<HTMLLinkElement>('link[rel~="icon"]')?.getAttribute('href')).toBe(
      '/tenant-2.png',
    )
  })
})

describe('the old seed-based functions', () => {
  it('warn once in development, naming the replacement', async () => {
    const { resetThemeWarning } = await import('../src/theme/useTenantTheme')
    resetThemeWarning()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    applyTenantTheme({ primary: 'indigo' })
    applyTenantTheme({ primary: 'orange' })
    clearTenantTheme()
    expect(warn).toHaveBeenCalledTimes(1)
    expect(String(warn.mock.calls[0]?.[0])).toContain('PThemeProvider')
    expect(String(warn.mock.calls[0]?.[0])).toContain('applyTenantTheme()')
    warn.mockRestore()
  })

  it('write to the element they are given, not to the page', () => {
    const pane = document.createElement('div')
    applyTenantTheme({ primary: 'indigo' }, pane)
    expect(pane.style.getPropertyValue('--ui-color-primary-500')).toMatch(/^oklch\(/)
    expect(primary500()).toBe('')
    clearTenantTheme(pane)
    expect(pane.style.getPropertyValue('--ui-color-primary-500')).toBe('')
  })
})

describe('composables use the state of their own app', () => {
  const inApp = <T>(
    fn: () => T,
    theme?: Parameters<typeof createThemeState>[0],
    install = true,
  ) => {
    let out: T | undefined
    const app = createApp({
      setup() {
        out = fn()
        return () => h('div')
      },
    })
    if (install) app.use(PlatformUI, { theme })
    app.mount(document.createElement('div'))
    return { out: out as T, app }
  }

  it('useDensity keeps the density per app and writes the attribute on the page', () => {
    const a = inApp(() => useDensity(), { density: 'compact' })
    const b = inApp(() => useDensity())
    expect(a.out.density.value).toBe('compact')
    expect(b.out.density.value).toBe('comfortable')
    b.out.set('compact')
    expect(root.dataset.density).toBe('compact')
    expect(b.out.density.value).toBe('compact')
    expect(a.out.density.value).toBe('compact')
    a.out.set('comfortable')
    expect(a.out.density.value).toBe('comfortable')
    expect(b.out.density.value).toBe('compact')
  })

  it('useDensity writes a pane without changing the app density', () => {
    const { out } = inApp(() => useDensity())
    const pane = document.createElement('div')
    out.set('compact', pane)
    expect(pane.dataset.density).toBe('compact')
    expect(out.density.value).toBe('comfortable')
  })

  it('PlatformUI keeps a theme state that the host already provided', () => {
    const state = createThemeState({ mode: 'dark' })
    const app = createApp({ render: () => h('div') })
    app.provide(themeStateKey, state)
    app.use(PlatformUI, { theme: { mode: 'light' } })
    expect(app.runWithContext(() => useTheme())).toBe(state)
    expect(state.mode.value).toBe('dark')
  })

  it('useDensity says what to do when PlatformUI is missing', () => {
    expect(() => useDensity()).toThrow(/Install PlatformUI first/)
  })

  it('useThemeMode starts from the mode the app was given, and reports changes back', async () => {
    const { out, app } = inApp(() => ({ mode: useThemeMode(), state: useTheme() }), {
      mode: 'dark',
    })
    expect(out.mode.resolved.value).toBe('dark')
    out.mode.preference.value = 'light'
    await nextTick()
    expect(out.state.mode.value).toBe('light')
    app.unmount()
  })

  it('useThemeMode defers to a host that owns the colour mode', () => {
    const preference = ref<'light' | 'dark' | 'auto'>('dark')
    const resolved = ref<'light' | 'dark'>('dark')
    const state = createThemeState()
    state.modeBinding = { preference, resolved }
    let seen: ReturnType<typeof useThemeMode> | undefined
    const app = createApp({
      setup() {
        seen = useThemeMode()
        return () => h('div')
      },
    })
    app.provide(themeStateKey, state)
    app.mount(document.createElement('div'))
    expect(seen!.preference).toBe(preference)
    expect(seen!.resolved).toBe(resolved)
    seen!.preference.value = 'light'
    expect(preference.value).toBe('light')
  })

  it('useTenantTheme reads the cache into its own ref and keeps it per app', () => {
    applyTenantTheme({ primary: 'indigo' })
    const a = inApp(() => useTenantTheme())
    const b = inApp(() => useTenantTheme())
    expect(a.out.primary.value).toBe('indigo')
    a.out.clear()
    expect(a.out.primary.value).toBeNull()
    expect(readCachedTheme()).toBeNull()
    expect(a.out.apply({ primary: 'orange' }).ok).toBe(true)
    expect(a.out.primary.value).toBe('orange')
    expect(b.out.primary.value).toBe('indigo')
    expect(a.out.apply({ primary: 'blue' }).ok).toBe(false)
    expect(a.out.primary.value).toBe('orange')
  })

  it('useTenantTheme works without PlatformUI, with a ref of its own', () => {
    const { out } = inApp(() => [useTenantTheme(), useTenantTheme()] as const, undefined, false)
    expect(out[0].primary).not.toBe(out[1].primary)
  })
})
