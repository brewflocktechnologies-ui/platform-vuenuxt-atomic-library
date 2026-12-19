import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { primaryPaletteVerdicts } from '@brewflocktechnologies-ui/ui-tokens/theme'
import { compile, compileToCss, assertSafeVars } from '../src/compile'
import { APPROVED_FONT_FAMILIES } from '../src/assets/fonts'
import { CSS_GZIP_LIMIT } from '../src/contract'
import { presetNames, presetPackage } from '../src/preset'
import { validate } from '../src/validate'
import {
  brokenNames,
  compileSchema,
  expectedOf,
  goodTenants,
  loadFixture,
  pack,
  primary,
  srgb,
} from './helpers'

const golden = join(__dirname, '__golden__')
const artifactSchema = compileSchema('theme-artifact.schema.json')

/** Golden files change only on purpose: run with UPDATE_GOLDEN=1, then look at the diff. */
function matchGolden(name: string, actual: string) {
  const file = join(golden, name)
  if (process.env.UPDATE_GOLDEN === '1') {
    mkdirSync(golden, { recursive: true })
    writeFileSync(file, actual)
  }
  expect(existsSync(file), `${name} is missing. Run UPDATE_GOLDEN=1 pnpm test`).toBe(true)
  expect(actual).toBe(readFileSync(file, 'utf8'))
}

const ok = (files: Parameters<typeof compile>[0], options?: Parameters<typeof compile>[1]) => {
  const r = compile(files, options)
  if (!r.ok) throw new Error(r.errors.map((e) => `${e.code}: ${e.message}`).join('\n'))
  return r
}

describe('the demo tenants', () => {
  for (const name of goodTenants) {
    it(`${name} compiles to an artefact that matches its schema and its golden files`, () => {
      const { artifact } = ok(loadFixture(name))
      expect(artifactSchema(artifact), JSON.stringify(artifactSchema.errors)).toBe(true)
      matchGolden(`${name}.artifact.json`, JSON.stringify(artifact, null, 2) + '\n')
      matchGolden(`${name}.css`, compileToCss(artifact) + '\n')
      matchGolden(
        `${name}.scoped.css`,
        compileToCss(artifact, { selector: '[data-theme-scope="demo-scope"]' }) + '\n',
      )
    })
  }

  it('gives the same artefact and revision for the same input, every time', () => {
    for (const name of goodTenants) {
      const first = ok(loadFixture(name)).artifact
      const second = ok(loadFixture(name)).artifact
      expect(JSON.stringify(second), name).toBe(JSON.stringify(first))
      expect(second.revision, name).toBe(first.revision)
      expect(compileToCss(second), name).toBe(compileToCss(first))
    }
  })

  it('baseline changes nothing, so the Nuxt UI default applies', () => {
    const { artifact } = ok(loadFixture('baseline'))
    expect(artifact.vars).toEqual({ shared: {}, light: {}, dark: {} })
    expect(artifact.report.mapped).toEqual([])
    expect(artifact.report.defaulted).toContain('color.action.primary')
    expect(compileToCss(artifact)).toBe(`/* theme baseline ${artifact.revision} */\n`)
  })

  it('northstar sets the brand colour, radius and fonts, and points primary at the right shades', () => {
    const { artifact } = ok(loadFixture('northstar'))
    expect(artifact.vars.shared['--ui-radius']).toBe('0.5rem')
    expect(artifact.vars.shared['--font-sans']).toBe('Inter, system-ui, sans-serif')
    expect(artifact.vars.light['--ui-primary']).toMatch(/^var\(--ui-color-primary-\d+\)$/)
    expect(Number(artifact.vars.dark['--ui-primary']?.match(/(\d+)\)$/)?.[1])).toBeLessThanOrEqual(
      Number(artifact.vars.light['--ui-primary']?.match(/(\d+)\)$/)?.[1]),
    )
    expect(artifact.density).toBe('comfortable')
  })

  it('gives the same artefact and revision every time, and a new revision for a new colour', () => {
    const a = ok(loadFixture('trailhead')).artifact
    const b = ok(loadFixture('trailhead')).artifact
    expect(JSON.stringify(a)).toBe(JSON.stringify(b))
    expect(ok(loadFixture('bloom')).artifact.revision).not.toBe(a.revision)
    expect(a.revision).toMatch(/^[0-9a-f]{16}$/)
  })

  it('does not depend on the order of the keys in the files', () => {
    const files = loadFixture('trailhead')
    const reordered = {
      ...files,
      'tokens/base.tokens.json': JSON.stringify(
        Object.fromEntries(
          Object.entries(JSON.parse(files['tokens/base.tokens.json'] as string)).reverse(),
        ),
      ),
    }
    expect(ok(reordered).artifact.revision).toBe(ok(files).artifact.revision)
  })
})

describe('broken packages', () => {
  for (const name of brokenNames()) {
    const { code } = expectedOf(name)
    it(`${name}: is refused with ${code}`, () => {
      const r = validate(loadFixture(name, true))
      expect(r.ok).toBe(false)
      expect(r.errors.map((e) => e.code)).toContain(code)
      expect(compile(loadFixture(name, true)).ok).toBe(false)
    })
  }

  it('reports every problem together, not just the first', () => {
    const r = validate(
      pack({
        color: {
          $type: 'color',
          action: { primary: { $value: '#fff3a0' }, secondary: { $value: '{missing.token}' } },
        },
        shape: { radius: { md: { $type: 'dimension', $value: { value: 40, unit: 'px' } } } },
        typography: { family: { $type: 'fontFamily', sans: { $value: ['Comic Sans'] } } },
      }),
    )
    const codes = r.errors.map((e) => e.code)
    expect(codes).toEqual(
      expect.arrayContaining([
        'alias-missing',
        'policy-stage',
        'radius-out-of-range',
        'font-family-not-approved',
        'contrast-too-low',
      ]),
    )
  })

  it('accepts the PRD demo blue, which sits on the info hue, and still refuses a primary on the error hue', () => {
    expect(validate(pack(primary(srgb('#2548b8')))).errors).toEqual([])
    const red = validate(pack(primary(srgb('#d9381e'))))
    expect(red.errors.map((e) => e.code)).toContain('hue-too-close')
  })

  it('gives a suggestion for low contrast, with a colour that passes', () => {
    const r = validate(loadFixture('low-contrast', true))
    const withHint = r.errors.find((e) => e.code === 'contrast-too-low' && e.suggestion)
    expect(withHint?.suggestion).toMatch(/#[0-9a-f]{6}/)
  })

  it('says which tenant a stage A package may not change', () => {
    const r = validate(loadFixture('stage-b-in-stage-a', true))
    expect(r.errors.find((e) => e.code === 'policy-stage')?.message).toContain('neutral colours')
  })

  it('refuses a manifest for another tenant', () => {
    const r = validate(loadFixture('northstar'), { tenantId: 'someone-else' })
    expect(r.errors.map((e) => e.code)).toEqual(['manifest-invalid'])
    expect(validate(loadFixture('northstar'), { tenantId: 'northstar' }).ok).toBe(true)
  })

  it('refuses a radius in rem outside the range, and a radius that is not a length', () => {
    expect(
      validate(
        pack({
          shape: { radius: { md: { $type: 'dimension', $value: { value: 2, unit: 'rem' } } } },
        }),
      ).errors[0]?.code,
    ).toBe('radius-out-of-range')
    expect(
      validate(
        pack({
          shape: { radius: { md: { $type: 'dimension', $value: { value: 2, unit: 'em' } } } },
        }),
      ).errors[0]?.code,
    ).toBe('required-token-invalid')
    expect(
      validate(pack({ shape: { radius: { md: { $type: 'number', $value: 2 } } } })).errors[0]?.code,
    ).toBe('required-token-invalid')
    const rem = ok(
      pack({
        shape: { radius: { md: { $type: 'dimension', $value: { value: 0.75, unit: 'rem' } } } },
      }),
    ).artifact
    expect(rem.vars.shared['--ui-radius']).toBe('0.75rem')
    expect(
      ok(
        pack({
          shape: { radius: { md: { $type: 'dimension', $value: { value: 0, unit: 'px' } } } },
        }),
      ).artifact.vars.shared['--ui-radius'],
    ).toBe('0rem')
  })

  it('refuses a font family that is not a font and one that is not on the list', () => {
    expect(
      validate(
        pack({ typography: { family: { sans: { $type: 'color', $value: srgb('#000000') } } } }),
      ).errors[0]?.code,
    ).toBe('required-token-invalid')
    expect(
      validate(
        pack({ typography: { family: { sans: { $type: 'fontFamily', $value: 'Wingdings' } } } }),
      ).errors[0]?.code,
    ).toBe('font-family-not-approved')
    expect(APPROVED_FONT_FAMILIES).toContain('Inter')
    const quoted = ok(
      pack({
        typography: {
          family: { $type: 'fontFamily', sans: { $value: ['Playfair Display', 'serif'] } },
        },
      }),
    ).artifact
    expect(quoted.vars.shared['--font-sans']).toBe('"Playfair Display", serif')
  })
})

describe('scales a tenant supplies', () => {
  const shades = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]
  const scale = (l: number[]) =>
    Object.fromEntries(
      shades.map((s, i) => [
        String(s),
        { $value: { colorSpace: 'oklch', components: [l[i], 0.12, 270] } },
      ]),
    )
  const lightToDark = [0.97, 0.93, 0.87, 0.8, 0.72, 0.63, 0.54, 0.45, 0.37, 0.3, 0.22]

  it('uses a full scale as it is, at the shades Nuxt UI reads', () => {
    const { artifact } = ok(
      pack({ color: { $type: 'color', action: { primary: scale(lightToDark) } } }),
    )
    expect(artifact.vars.shared['--ui-color-primary-500']).toBe('oklch(0.63 0.12 270)')
    expect(artifact.vars.light['--ui-primary']).toBe('var(--ui-color-primary-500)')
    expect(artifact.vars.dark['--ui-primary']).toBe('var(--ui-color-primary-400)')
  })

  it('refuses a scale with a missing shade or a shade that is not a colour', () => {
    const missing = scale(lightToDark) as Record<string, unknown>
    delete missing['300']
    expect(
      validate(pack({ color: { $type: 'color', action: { primary: missing } } })).errors[0]
        ?.message,
    ).toContain('missing 300')
    const notColour = { ...scale(lightToDark), '300': { $type: 'number', $value: 1 } }
    expect(
      validate(pack({ color: { $type: 'color', action: { primary: notColour } } })).errors[0]?.code,
    ).toBe('required-token-invalid')
  })

  it('warns, without refusing, about a shade that no screen can show', () => {
    const wide = scale(lightToDark) as Record<string, { $value: { components: number[] } }>
    wide['500'] = { $value: { colorSpace: 'oklch', components: [0.63, 0.5, 270] } as never }
    const r = validate(pack({ color: { $type: 'color', action: { primary: wide } } }))
    expect(r.warnings.map((w) => w.code)).toContain('palette-out-of-gamut')
  })

  it('refuses a dark mode scale that does not hold up on a dark page', () => {
    const darkOnly = scale([0.4, 0.37, 0.34, 0.31, 0.28, 0.25, 0.22, 0.19, 0.16, 0.13, 0.1])
    const files = pack(
      primary(srgb('#3b43b8')),
      { tokens: { base: 'tokens/base.tokens.json', dark: 'tokens/dark.tokens.json' } },
      {
        'tokens/dark.tokens.json': JSON.stringify({
          color: { $type: 'color', action: { primary: darkOnly } },
        }),
      },
    )
    expect(
      validate(files).errors.some(
        (e) => e.code === 'contrast-too-low' && e.message.includes('dark mode'),
      ),
    ).toBe(true)
  })

  it('gives a dark mode its own scale when the dark file has a different brand colour', () => {
    const files = pack(
      primary(srgb('#3b43b8')),
      { tokens: { base: 'tokens/base.tokens.json', dark: 'tokens/dark.tokens.json' } },
      {
        'tokens/dark.tokens.json': JSON.stringify(primary(srgb('#8f96e8'))),
      },
    )
    const { artifact } = ok(files)
    expect(Object.keys(artifact.vars.light).some((k) => k.startsWith('--ui-color-primary-'))).toBe(
      true,
    )
    expect(Object.keys(artifact.vars.dark).some((k) => k.startsWith('--ui-color-primary-'))).toBe(
      true,
    )
    expect(Object.keys(artifact.vars.shared).some((k) => k.startsWith('--ui-color-primary-'))).toBe(
      false,
    )
  })
})

describe('mappings', () => {
  it('lets a tenant keep its own names', () => {
    const files = pack(
      {
        brand: { $type: 'color', blue: { $value: srgb('#3b43b8') } },
        corner: { $type: 'dimension', md: { $value: { value: 6, unit: 'px' } } },
      },
      { mappings: { 'color.action.primary': '{brand.blue}', 'shape.radius.md': '{corner.md}' } },
    )
    const r = ok(files)
    expect(r.artifact.report.mapped).toEqual(
      expect.arrayContaining(['color.action.primary', 'shape.radius.md']),
    )
    expect(r.artifact.report.unknown).toEqual([])
    expect(r.artifact.vars.shared['--ui-radius']).toBe('0.375rem')
  })

  it('reports a mapping that points nowhere', () => {
    const r = validate(pack({}, { mappings: { 'color.action.primary': '{brand.blue}' } }))
    expect(r.errors[0]).toMatchObject({
      code: 'alias-missing',
      path: 'mappings.color.action.primary',
    })
  })

  it('refuses a mapping that would change something stage A may not', () => {
    const r = validate(
      pack(
        { x: { $type: 'color', $value: srgb('#112233') } },
        { mappings: { 'color.surface.default': '{x}' } },
      ),
    )
    expect(r.errors[0]).toMatchObject({
      code: 'policy-stage',
      path: 'mappings.color.surface.default',
    })
  })
})

describe('unknown tokens', () => {
  it('are listed, warned about and never applied', () => {
    const files = pack({
      ...primary(srgb('#3b43b8')),
      brand: { $type: 'number', logoScale: { $value: 2 } },
    })
    const r = ok(files)
    expect(r.artifact.report.unknown).toEqual(['brand.logoScale'])
    expect(r.warnings.map((w) => w.code)).toEqual(['token-unused'])
    expect(JSON.stringify(r.artifact.vars)).not.toContain('logoScale')
  })
})

describe('stage B', () => {
  const neutrals = (
    text: string,
    muted: string,
    bg: string,
    elevated: string,
    border: string,
    neutral: string,
  ) => ({
    color: {
      $type: 'color',
      neutral: { $value: srgb(neutral) },
      text: { default: { $value: srgb(text) }, muted: { $value: srgb(muted) } },
      surface: { default: { $value: srgb(bg) }, elevated: { $value: srgb(elevated) } },
      border: { default: { $value: srgb(border) } },
    },
  })
  const stageBFiles = () =>
    pack(
      {
        ...primary(srgb('#3b43b8')),
        ...neutrals('#1e293b', '#475569', '#ffffff', '#f1f5f9', '#cbd5e1', '#64748b'),
      },
      { tokens: { base: 'tokens/base.tokens.json', dark: 'tokens/dark.tokens.json' } },
      {
        'tokens/dark.tokens.json': JSON.stringify(
          neutrals('#e2e8f0', '#94a3b8', '#0f172a', '#1e293b', '#334155', '#94a3b8'),
        ),
      },
    )

  it('is refused for a stage A tenant and accepted for a stage B tenant', () => {
    expect(validate(stageBFiles()).errors.filter((e) => e.code === 'policy-stage')).toHaveLength(6)
    const r = compile(stageBFiles(), { stage: 'b' })
    expect(r.ok, r.ok ? '' : JSON.stringify(r.errors.map((e) => e.message))).toBe(true)
    if (!r.ok) return
    expect(r.artifact.stage).toBe('b')
    expect(r.artifact.vars.light['--ui-text']).toBe('oklch(0.279 0.037 260.031)')
    expect(r.artifact.vars.dark['--ui-bg']).toMatch(/^oklch\(/)
    expect(r.artifact.vars.light['--ui-bg-elevated']).toBeDefined()
    expect(
      r.artifact.vars.shared['--ui-color-neutral-500'] ??
        r.artifact.vars.light['--ui-color-neutral-500'],
    ).toBeDefined()
    expect(r.artifact.vars.light['--ui-neutral']).toBeUndefined()
    expect(artifactSchema(r.artifact)).toBe(true)
  })

  it('also reads a secondary colour and feedback colours as scales', () => {
    const files = pack({
      ...primary(srgb('#3b43b8')),
      color: {
        $type: 'color',
        action: { primary: { $value: srgb('#3b43b8') }, secondary: { $value: srgb('#6b3fa0') } },
      },
    })
    const r = validate(files, { stage: 'b' })
    expect(r.normalized?.scales.secondary).toBeDefined()
    expect(r.report.mapped).toContain('color.action.secondary')
    expect(r.report.defaulted).toContain('color.feedback.success')
  })

  it('checks the neutral colours for contrast too', () => {
    const lowText = {
      color: {
        $type: 'color',
        text: { muted: { $value: srgb('#e5e7eb') } },
        surface: { default: { $value: srgb('#ffffff') } },
      },
    }
    const r = validate(pack(lowText), { stage: 'b' })
    expect(
      r.errors.some((e) => e.code === 'contrast-too-low' && e.path?.startsWith('text.muted')),
    ).toBe(true)
  })

  it('refuses a neutral colour that is not a colour', () => {
    const r = validate(pack({ color: { text: { default: { $type: 'number', $value: 1 } } } }), {
      stage: 'b',
    })
    expect(r.errors[0]?.code).toBe('required-token-invalid')
  })
})

describe('presets', () => {
  it('know every Tailwind palette', () => {
    expect(presetNames()).toHaveLength(26)
    expect(() => presetPackage('not-a-palette')).toThrow(/not a Tailwind palette/)
  })

  for (const name of presetNames()) {
    it(`${name} gets the same verdict as the token build`, () => {
      const verdict = (primaryPaletteVerdicts as Record<string, { allowed: boolean }>)[name]
      const checked = validate(presetPackage(name), { preset: name })
      expect(checked.ok, `${name}: ${checked.errors.map((e) => e.code).join(', ')}`).toBe(
        verdict?.allowed,
      )
    })
  }
})

describe('CSS', () => {
  const { artifact } = ok(loadFixture('northstar'))

  it('writes Nuxt UI-shaped rules in document mode and prefixed rules in scoped mode', () => {
    const css = compileToCss(artifact)
    expect(css).toMatch(/^\/\* theme northstar [0-9a-f]{16} \*\/\n:root \{/)
    expect(css).toContain(':root, .light {')
    expect(css).toContain('.dark {')
    const scoped = compileToCss(artifact, { selector: '[data-theme-scope="acme-1"]' })
    expect(scoped).toContain('[data-theme-scope="acme-1"] {')
    expect(scoped).toContain('[data-theme-scope="acme-1"].light {')
    expect(scoped).toContain('[data-theme-scope="acme-1"].dark {')
    expect(scoped).not.toContain(':root')
  })

  it('refuses a selector that could carry anything else', () => {
    for (const bad of [
      'body',
      '[data-theme-scope="x"] > *',
      '[data-theme-scope="a b"]',
      ':root {}',
      '[data-theme-scope="x"]{}',
      '',
    ]) {
      expect(() => compileToCss(artifact, { selector: bad || 'body' })).toThrow(
        /Unsafe CSS selector/,
      )
    }
  })

  it('never contains something that loads or runs', () => {
    for (const name of goodTenants) {
      const css = compileToCss(ok(loadFixture(name)).artifact)
      expect(css).not.toMatch(/url\(|@import|expression\(|javascript:|<|\\/i)
    }
  })

  it('refuses to write a value or a name it does not know', () => {
    for (const vars of [
      { '--ui-radius': 'url(http://x)' },
      { '--ui-radius': '1rem; color: red' },
      { '--ui-primary': 'var(--other)' },
      { '--font-sans': 'x, y; z' },
      { color: '#fff' },
      { '--evil-name': '1rem' },
    ])
      expect(() => assertSafeVars(vars as unknown as Record<string, string>)).toThrow(/Unsafe/)
    expect(() =>
      compileToCss({
        tenantId: 'x',
        revision: 'r',
        vars: { shared: { '--ui-radius': '@import x' }, light: {}, dark: {} },
      }),
    ).toThrow(/Unsafe/)
  })
})

describe('the stylesheet weighs little', () => {
  it('reports its size after gzip in the artefact, within the limit, and the schema allows it', () => {
    for (const name of goodTenants) {
      const result = compile(loadFixture(name))
      if (!result.ok) throw new Error(`${name} does not compile`)
      const bytes = result.artifact.report.cssGzipBytes
      expect(bytes, name).toBeGreaterThan(20)
      expect(bytes, name).toBeLessThan(CSS_GZIP_LIMIT)
      expect(artifactSchema(result.artifact), name).toBe(true)
    }
  })

  it('refuses a stylesheet over the limit, and says how big it is', () => {
    const result = compile(loadFixture('bloom'), { cssGzipLimit: 100 })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.errors).toHaveLength(1)
    expect(result.errors[0]).toMatchObject({ code: 'css-too-large', severity: 'error' })
    expect(result.errors[0]!.message).toMatch(/is \d+\.\d KB compressed, over the limit of 0\.1 KB/)
  })

  it('is 12 KB by default', () => {
    expect(CSS_GZIP_LIMIT).toBe(12288)
  })
})
