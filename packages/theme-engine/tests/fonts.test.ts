import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { checkAssets } from '../src/assets/check'
import {
  checkFont,
  compileFontFaces,
  fallbackFace,
  fallbackFor,
  fontPreloads,
  type FontInfo,
} from '../src/assets/font'
import { compile } from '../src/compile'
import type { ManifestFont, ThemeManifest } from '../src/contract'
import { nodeFontReader } from '../src/node'
import { pack } from './helpers'

const good = new Uint8Array(readFileSync(join(__dirname, 'corpus', 'symbols.woff2')))
const declared = (over: Partial<ManifestFont> = {}): ManifestFont => ({
  family: 'Brand Sans',
  file: 'assets/fonts/brand.woff2',
  weight: 400,
  style: 'normal',
  licence: 'open-licence',
  ...over,
})
const bytes = (edit: (b: Uint8Array, v: DataView) => void, from = good) => {
  const copy = new Uint8Array(from)
  edit(copy, new DataView(copy.buffer))
  return copy
}
const code = (b: Uint8Array, d = declared(), reader = nodeFontReader) =>
  checkFont(b, d, reader).problems.map((p) => p.code)

describe('checkFont', () => {
  it('accepts a real woff2 file and reads its metrics', () => {
    const r = checkFont(good, declared(), nodeFontReader)
    expect(r.problems).toEqual([])
    expect(r.info).toMatchObject({ unitsPerEm: 2000, embeddingRestricted: false })
    expect(r.info?.weightRange).toBeDefined()
  })

  it('checks only the header when no reader is given', () => {
    expect(checkFont(good, declared()).problems).toEqual([])
    expect(checkFont(good, declared()).info).toBeUndefined()
  })

  it('refuses a file that is not woff2, and says what it is', () => {
    const ttf = bytes((b, v) => v.setUint32(0, 0x00010000))
    expect(checkFont(ttf, declared()).problems[0]?.message).toContain('TrueType or OpenType')
    const woff = bytes((b, v) => v.setUint32(0, 0x774f4646))
    expect(checkFont(woff, declared()).problems[0]?.message).toContain('WOFF')
    expect(code(new TextEncoder().encode('x'.repeat(100)))).toEqual(['font-not-woff2'])
    expect(code(new Uint8Array(10))).toEqual(['font-not-woff2'])
  })

  it('refuses a file cut short, with the wrong length, too many tables, or a huge unpacked size', () => {
    expect(code(good.subarray(0, good.length - 10))).toEqual(['font-not-woff2'])
    expect(code(bytes((b, v) => v.setUint16(12, 500)))).toEqual(['font-not-woff2'])
    expect(code(bytes((b, v) => v.setUint16(12, 0)))).toEqual(['font-not-woff2'])
    expect(code(bytes((b, v) => v.setUint32(16, 0x7fffffff)))).toEqual(['font-not-woff2'])
  })

  it('refuses a file over the size limit', () => {
    expect(code(new Uint8Array(401 * 1024))).toEqual(['file-too-large'])
  })

  it('refuses a damaged body that the parser cannot read', () => {
    const damaged = bytes((b) => b.fill(0xff, 60, b.length))
    expect(code(damaged)).toEqual(['font-not-woff2'])
  })

  it('refuses a weight that does not match the file', () => {
    const fixed: FontInfo = {
      unitsPerEm: 1000,
      ascent: 900,
      descent: 200,
      lineGap: 0,
      xAvgCharWidth: 500,
      weightClass: 700,
      embeddingRestricted: false,
    }
    expect(code(good, declared({ weight: 400 }), () => fixed)).toEqual(['font-metadata-mismatch'])
    expect(code(good, declared({ weight: 700 }), () => fixed)).toEqual([])
    const range = { ...fixed, weightRange: { min: 300, max: 700 } }
    expect(code(good, declared({ weight: 500 }), () => range)).toEqual([])
    expect(code(good, declared({ weight: 900 }), () => range)).toEqual(['font-metadata-mismatch'])
  })

  it('refuses a font that asks not to be embedded', () => {
    const restricted: FontInfo = {
      unitsPerEm: 1000,
      ascent: 900,
      descent: 200,
      lineGap: 0,
      xAvgCharWidth: 500,
      weightClass: 400,
      embeddingRestricted: true,
    }
    expect(code(good, declared(), () => restricted)).toEqual(['font-embedding-restricted'])
  })

  it('refuses a font with no licence', () => {
    const noLicence = { ...declared(), licence: undefined } as unknown as ManifestFont
    expect(code(good, noLicence)).toEqual(['font-licence-missing'])
  })
})

describe('fallback faces', () => {
  const info: FontInfo = {
    unitsPerEm: 2048,
    ascent: 1984,
    descent: 494,
    lineGap: 0,
    xAvgCharWidth: 1100,
    weightClass: 400,
    embeddingRestricted: false,
  }

  it('matches the average width and scales the vertical metrics by it', () => {
    const f = fallbackFace('Brand Sans', info, 'Arial')
    expect(f.family).toBe('Brand Sans Fallback')
    expect(f.sizeAdjust).toBeCloseTo(121.68, 1)
    expect(f.ascentOverride).toBeCloseTo((1984 / (2048 * 1.2168)) * 100, 1)
    expect(f.descentOverride).toBeCloseTo((494 / (2048 * 1.2168)) * 100, 1)
    expect(f.lineGapOverride).toBe(0)
  })

  it('gives a font that is the same as the fallback no adjustment', () => {
    const arial = {
      unitsPerEm: 2048,
      ascent: 1854,
      descent: 434,
      lineGap: 67,
      xAvgCharWidth: 904,
      weightClass: 400,
      embeddingRestricted: false,
    }
    const f = fallbackFace('Same', arial, 'Arial')
    expect(f).toMatchObject({
      sizeAdjust: 100,
      ascentOverride: 90.53,
      descentOverride: 21.19,
      lineGapOverride: 3.27,
    })
  })

  it('picks a fallback of the right shape', () => {
    expect(fallbackFor(['Brand', 'sans-serif'])).toBe('Arial')
    expect(fallbackFor(['Brand', 'serif'])).toBe('Times New Roman')
    expect(fallbackFor(['Brand', 'Georgia', 'serif'])).toBe('Times New Roman')
    expect(fallbackFor(['Brand', 'ui-monospace', 'monospace'])).toBe('Courier New')
    expect(fallbackFor([])).toBe('Arial')
  })
})

describe('a package with fonts', () => {
  const manifest = (fonts: ManifestFont[]) =>
    JSON.parse(pack({}, { assets: { fonts } })['manifest.json'] as string) as ThemeManifest
  const files = { 'assets/fonts/brand.woff2': good }

  it('stores the font by its hash, lists it, and builds a fallback face', () => {
    const r = checkAssets(files, manifest([declared({ weight: 400 })]), {
      fontReader: nodeFontReader,
      fontStacks: { sans: ['Brand Sans', 'sans-serif'] },
    })
    expect(r.problems).toEqual([])
    expect(r.assets).toHaveLength(1)
    expect(r.assets[0]).toMatchObject({ kind: 'font', bytes: good.length })
    expect(r.fonts[0]).toMatchObject({
      family: 'Brand Sans',
      display: 'swap',
      asset: r.assets[0]?.path,
    })
    expect(r.fonts[0]?.fallback).toMatchObject({ family: 'Brand Sans Fallback', local: 'Arial' })
    expect(r.outputs[r.assets[0]?.path as string]).toEqual(good)
  })

  it('refuses more than four weights or six files, and a missing file', () => {
    const many = [100, 200, 300, 400, 500].map((weight) => declared({ weight }))
    expect(
      checkAssets(files, manifest(many)).problems.some(
        (p) => p.code === 'asset-limit' && p.message.includes('weights'),
      ),
    ).toBe(true)
    const seven = Array.from({ length: 7 }, (_, i) =>
      declared({ file: `assets/fonts/f${i}.woff2` }),
    )
    expect(
      checkAssets(files, manifest(seven)).problems.some((p) => p.message.includes('font files')),
    ).toBe(true)
    expect(checkAssets({}, manifest([declared()])).problems[0]?.code).toBe('file-missing')
  })

  it('writes @font-face rules from the hashed name, with swap, and a preload for the regular weight', () => {
    const r = checkAssets(
      files,
      manifest([declared({ weight: 400 }), declared({ weight: 400, style: 'italic' })]),
      { fontReader: nodeFontReader, fontStacks: { sans: ['Brand Sans'] } },
    )
    const input = { tenantId: 'acme', revision: 'abc123', fonts: r.fonts, assets: r.assets }
    const css = compileFontFaces(input, { baseUrl: '/themes' })
    const stored = r.assets[0]?.path
    expect(css).toContain(`src: url("/themes/acme/abc123/${stored}") format("woff2");`)
    expect(css).toContain('font-display: swap;')
    expect(css).toContain('src: local("Arial");')
    expect(css.match(/Brand Sans Fallback/g)).toHaveLength(1)
    expect(fontPreloads(input)).toEqual([`/themes/acme/abc123/${stored}`])
    expect(fontPreloads({ ...input, fonts: [{ ...r.fonts[0]!, weight: 700 }] })).toHaveLength(1)
    expect(() => compileFontFaces(input, { baseUrl: '//evil' })).toThrow(/Unsafe/)
    expect(compileFontFaces({ ...input, assets: [] })).toBe('')
  })

  it('puts the adjusted fallback after the web font in the font variable', () => {
    const tokens = {
      typography: {
        family: { $type: 'fontFamily', sans: { $value: ['Brand Sans', 'Arial', 'sans-serif'] } },
      },
    }
    const result = compile(pack(tokens, { assets: { fonts: [declared()] } }, files), {
      fontReader: nodeFontReader,
    })
    expect(result.ok, result.ok ? '' : JSON.stringify(result.errors.map((e) => e.message))).toBe(
      true,
    )
    if (!result.ok) return
    expect(result.artifact.vars.shared['--font-sans']).toBe(
      '"Brand Sans", "Brand Sans Fallback", Arial, sans-serif',
    )
    expect(result.artifact.fonts?.[0]?.fallback?.family).toBe('Brand Sans Fallback')
  })

  it('changes the revision when one byte of the font changes', () => {
    const a = compile(pack({}, { assets: { fonts: [declared()] } }, files), {
      fontReader: nodeFontReader,
    })
    const changed = bytes((b) => (b[b.length - 1] = (b[b.length - 1] as number) ^ 1))
    const b = compile(
      pack({}, { assets: { fonts: [declared()] } }, { 'assets/fonts/brand.woff2': changed }),
    )
    expect(a.ok && b.ok && a.artifact.revision !== b.artifact.revision).toBe(true)
  })
})
