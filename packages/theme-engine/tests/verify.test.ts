import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { compile } from '../src/compile'
import type { ArtifactAsset, ManifestFont } from '../src/contract'
import { nodeFontReader } from '../src/node'
import { verifyArtifact, verifyAssetBytes } from '../src/verify'
import { sha256Integrity } from '../src/sha256'
import { pack } from './helpers'

const golden = (name: string) =>
  JSON.parse(readFileSync(join(__dirname, '__golden__', `${name}.artifact.json`), 'utf8'))
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v))
const reason = (v: unknown, expected?: { tenantId?: string; revision?: string }) => {
  const r = verifyArtifact(v, expected)
  return r.ok ? null : r.reason
}

describe('verifyArtifact', () => {
  it('accepts every compiled artefact, and checks the tenant and revision asked for', () => {
    for (const name of ['northstar', 'trailhead', 'bloom', 'baseline']) {
      const a = golden(name)
      expect(verifyArtifact(a, { tenantId: a.tenantId, revision: a.revision }).ok, name).toBe(true)
    }
  })

  it('accepts an artefact with an uploaded font', () => {
    const font: ManifestFont = {
      family: 'Brand Sans',
      file: 'assets/fonts/brand.woff2',
      weight: 400,
      style: 'normal',
      licence: 'open-licence',
    }
    const woff2 = new Uint8Array(readFileSync(join(__dirname, 'corpus', 'symbols.woff2')))
    const r = compile(pack({}, { assets: { fonts: [font] } }, { [font.file]: woff2 }), {
      fontReader: nodeFontReader,
    })
    expect(r.ok).toBe(true)
    if (r.ok) expect(verifyArtifact(JSON.parse(JSON.stringify(r.artifact))).ok).toBe(true)
  })

  it('refuses something that is not an artefact', () => {
    for (const v of [null, undefined, 'x', 4, [], true])
      expect(reason(v)).toBe('it is not an object')
  })

  it('refuses a changed value: the revision no longer matches', () => {
    const a = clone(golden('bloom'))
    a.vars.shared['--ui-radius'] = '0rem'
    expect(reason(a)).toBe('its revision does not match its content')
    const b = clone(golden('bloom'))
    b.density = 'compact'
    expect(reason(b)).toBe('its revision does not match its content')
    const c = clone(golden('bloom'))
    c.assets = []
    expect(reason(c)).toBe('its revision does not match its content')
  })

  it('refuses a variable the compiler never writes, even when the revision is recomputed', () => {
    const a = clone(golden('bloom'))
    a.vars.shared['--ui-radius'] = 'red; background: url(https://evil.example)'
    expect(reason(a)).toContain('vars.shared has an unsafe entry')
  })

  it('refuses the wrong tenant or the wrong revision', () => {
    const a = golden('bloom')
    expect(reason(a, { tenantId: 'northstar' })).toBe('it belongs to another tenant')
    expect(reason(a, { revision: '0000000000000000' })).toBe(
      'it is not the revision that was asked for',
    )
  })

  it('names the first thing that is wrong in the shape', () => {
    const base = golden('bloom')
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the test edits a shape that is wrong on purpose
    const cases: Array<[(a: Record<string, any>) => void, string]> = [
      [(a) => (a.schema = 'theme-artifact/2'), 'its schema is not theme-artifact/1'],
      [(a) => (a.tenantId = 'A'), 'its tenantId is not valid'],
      [(a) => (a.name = ''), 'its name is not valid'],
      [(a) => (a.revision = 'xyz'), 'its revision is not valid'],
      [(a) => (a.contract = '2'), 'its contract is not 1'],
      [(a) => (a.stage = 'c'), 'its stage is not valid'],
      [(a) => (a.density = 'huge'), 'its density is not valid'],
      [(a) => (a.source = {}), 'its source hash is not valid'],
      [(a) => delete a.vars, 'it has no vars'],
      [(a) => (a.vars.dark = null), 'vars.dark is missing'],
      [(a) => delete a.assets, 'it has no assets list'],
      [(a) => (a.assets = [null]), 'an asset is not an object'],
      [(a) => (a.assets[0].kind = 'script'), 'an asset has an unknown kind'],
      [(a) => (a.assets[0].path = '../x.svg'), 'an asset has an unsafe file name'],
      [(a) => (a.assets[0].hash = 'md5-x'), 'an asset has no valid hash'],
      [(a) => (a.assets[0].bytes = -1), 'an asset has no valid size'],
      [(a) => (a.fonts = 'x'), 'fonts is not a list'],
      [(a) => (a.icons = {}), 'icons is not a list'],
      [(a) => delete a.report, 'it has no report'],
    ]
    for (const [edit, expected] of cases) {
      const a = clone(base)
      edit(a)
      expect(reason(a), expected).toBe(expected)
    }
  })

  it('checks fonts and fallbacks before the hash', () => {
    const font = {
      family: 'Brand Sans',
      weight: 400,
      style: 'normal',
      display: 'swap',
      asset: 'aaaaaaaaaaaaaaaa.woff2',
      fallback: {
        family: 'Brand Sans Fallback',
        local: 'Arial',
        sizeAdjust: 100,
        ascentOverride: 90,
        descentOverride: 20,
        lineGapOverride: 0,
      },
    }
    const asset = {
      kind: 'font',
      path: 'aaaaaaaaaaaaaaaa.woff2',
      hash: sha256Integrity('x'),
      bytes: 1,
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the test edits a shape that is wrong on purpose
    const make = (edit: (f: Record<string, any>) => void, withAsset = true) => {
      const a = clone(golden('baseline'))
      a.assets = withAsset ? [asset] : []
      const f = clone(font)
      edit(f)
      a.fonts = [f]
      return a
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the test edits a shape that is wrong on purpose
    const cases: Array<[(f: Record<string, any>) => void, string, boolean?]> = [
      [(f) => (f.family = 'a;b'), 'a font has an unsafe family'],
      [(f) => (f.weight = 0), 'a font has no valid weight'],
      [(f) => (f.style = 'oblique'), 'a font has no valid style'],
      [(f) => (f.display = 'block'), 'a font has no valid display'],
      [() => undefined, 'a font points at a file that is not listed', false],
      [(f) => (f.fallback = 3), 'a font has a bad fallback'],
      [(f) => (f.fallback.family = '"}'), 'a fallback has an unsafe family'],
      [(f) => (f.fallback.local = 'Comic Sans'), 'a fallback uses an unknown local font'],
      [(f) => (f.fallback.sizeAdjust = 1e9), 'a fallback has a value out of range'],
    ]
    for (const [edit, expected, withAsset] of cases)
      expect(reason(make(edit, withAsset)), expected).toBe(expected)
    expect(reason(make(() => undefined))).toBe('its revision does not match its content')
    expect(reason({ ...make(() => undefined), fonts: [null] })).toBe('a font is not an object')
  })
})

describe('verifyAssetBytes', () => {
  const bytes = new TextEncoder().encode('<svg/>')
  const asset: ArtifactAsset = {
    kind: 'logo',
    path: 'aaaaaaaaaaaaaaaa.svg',
    hash: sha256Integrity(bytes),
    bytes: bytes.length,
  }

  it('accepts the file the artefact lists', () => {
    expect(verifyAssetBytes(asset, bytes)).toBe(true)
  })

  it('refuses a changed byte or a different length', () => {
    expect(verifyAssetBytes(asset, new TextEncoder().encode('<svg />'))).toBe(false)
    expect(verifyAssetBytes(asset, new TextEncoder().encode('<svh/>'))).toBe(false)
  })
})
