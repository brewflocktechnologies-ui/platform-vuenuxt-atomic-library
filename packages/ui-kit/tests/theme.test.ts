import { beforeEach, describe, expect, it } from 'vitest'
import {
  FAVICON_LIMITS,
  LOGO_LIMITS,
  STORAGE_KEYS,
  applyDensity,
  applyFavicon,
  applyTenantTheme,
  clearTenantTheme,
  readCachedTheme,
  themeBootstrapScript,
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
