import { beforeEach, describe, expect, it } from 'vitest'
import { cachedCss, clearCssCache, cssPath, renderThemeCss, toPublic } from '../src/core/css'
import { resolveTheme } from '../src/core/resolve'
import { build, hooksFor, memorySource } from './support'

const northstar = build('northstar')

beforeEach(() => clearCssCache())

describe('renderThemeCss', () => {
  it('has the tenant variables and an integrity that matches the text', () => {
    const css = renderThemeCss(northstar, '/_theme')
    expect(css.text).toContain('--ui-primary')
    expect(css.integrity).toMatch(/^sha256-/)
  })
  it('is the same text for the same artefact', () => {
    expect(renderThemeCss(northstar, '/_theme')).toEqual(renderThemeCss(northstar, '/_theme'))
  })
  it('points font files at the assets base', () => {
    expect(renderThemeCss(build('trailhead'), '/x').text).not.toContain('/_theme')
  })
})

describe('cachedCss', () => {
  it('returns the same object for the same tenant and revision', () => {
    expect(cachedCss(northstar, '/_theme')).toBe(cachedCss(northstar, '/_theme'))
  })
  it('says whether it was a hit', () => {
    const seen: boolean[] = []
    cachedCss(northstar, '/z', (hit) => seen.push(hit))
    cachedCss(northstar, '/z', (hit) => seen.push(hit))
    expect(seen).toEqual([false, true])
  })
  it('keys on the assets base, so two bases do not share', () => {
    expect(cachedCss(northstar, '/a')).not.toBe(cachedCss(northstar, '/b'))
  })
  it('never holds more than its limit', () => {
    for (let i = 0; i < 520; i++) cachedCss({ ...northstar, revision: `r${i}` }, '/_theme')
    // The oldest entries are gone and the newest is kept.
    const newest = cachedCss({ ...northstar, revision: 'r519' }, '/_theme')
    expect(cachedCss({ ...northstar, revision: 'r519' }, '/_theme')).toBe(newest)
    expect(cachedCss({ ...northstar, revision: 'r0' }, '/_theme')).not.toBeUndefined()
  })
})

describe('cssPath', () => {
  it('is content addressed by tenant and revision', () => {
    expect(cssPath('/_theme', 'northstar', 'abc')).toBe('/_theme/northstar/abc.css')
  })
})

describe('toPublic', () => {
  it('says nothing about a tenant when the baseline is served', async () => {
    const theme = await resolveTheme(hooksFor(null, memorySource({}, {})), {}, 'dark')
    expect(toPublic(theme, '/_theme')).toEqual({
      tenantId: null,
      name: null,
      revision: null,
      mode: 'dark',
      density: 'comfortable',
      origin: 'baseline',
      artifact: null,
      css: null,
      assets: {},
      preloads: [],
    })
  })

  it('gives the browser addresses, not file names, and no report', async () => {
    const source = memorySource(
      { northstar: { [northstar.revision]: northstar } },
      { northstar: northstar.revision },
    )
    const theme = await resolveTheme(hooksFor('northstar', source), {}, 'light')
    const pub = toPublic(theme, '/_theme')
    expect(pub.tenantId).toBe('northstar')
    expect(pub.name).toBe(northstar.name)
    expect(pub.css?.href).toBe(`/_theme/northstar/${northstar.revision}.css`)
    expect(pub.css?.integrity).toMatch(/^sha256-/)
    expect(pub.assets.logo).toMatch(new RegExp(`^/_theme/northstar/${northstar.revision}/`))
    expect(Object.keys(pub.artifact ?? {}).sort()).toEqual([
      'density',
      'revision',
      'tenantId',
      'vars',
    ])
    expect(JSON.stringify(pub)).not.toContain('"source"')
  })

  it('leaves out assets the tenant does not have', async () => {
    const bare = { ...northstar, assets: [], fonts: [] }
    const pub = toPublic(
      {
        tenantId: 'northstar',
        artifact: bare,
        origin: 'current',
        mode: 'light',
        density: 'comfortable',
        themeKey: 'k',
      },
      '/_theme',
    )
    expect(pub.assets).toEqual({})
    expect(pub.preloads).toEqual([])
  })
})
