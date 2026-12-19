import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  brokenNames,
  compileSchema,
  expectedOf,
  fixturesDir,
  goodTenants,
  readJson,
} from './helpers'

const validatePackage = compileSchema('theme-package.schema.json')
const validateArtifact = compileSchema('theme-artifact.schema.json')

const manifestOf = (dir: string) => readJson(join(dir, 'manifest.json'))

describe('theme-package manifest schema', () => {
  for (const name of goodTenants) {
    it(`accepts the ${name} fixture`, () => {
      const manifest = manifestOf(join(fixturesDir, name))
      expect(validatePackage(manifest), JSON.stringify(validatePackage.errors)).toBe(true)
    })
  }

  for (const name of brokenNames()) {
    const expected = expectedOf(name).code
    it(`${name}: ${expected === 'manifest-invalid' ? 'is rejected' : 'passes the manifest check (the problem is elsewhere)'}`, () => {
      const ok = validatePackage(manifestOf(join(fixturesDir, 'broken', name)))
      expect(ok, JSON.stringify(validatePackage.errors)).toBe(expected !== 'manifest-invalid')
    })
  }

  const base = { schema: 'theme-package/1', tenantId: 'acme-co', name: 'Acme', dtcg: '2025.10' }
  const reject: Record<string, unknown> = {
    'an unknown field': { ...base, theme: 'x' },
    'another DTCG version': { ...base, dtcg: '2021.0' },
    'another package version': { ...base, schema: 'theme-package/2' },
    'a tenant id with capitals': { ...base, tenantId: 'Acme' },
    'a tenant id that is too short': { ...base, tenantId: 'a' },
    'a path outside tokens/ and assets/': { ...base, tokens: { base: 'secrets/x.json' } },
    'a path that climbs out of the package': {
      ...base,
      assets: { logo: { light: 'assets/../../etc/passwd' } },
    },
    'an absolute path': { ...base, assets: { favicon: '/etc/passwd' } },
    'a font without a licence': {
      ...base,
      assets: {
        fonts: [{ family: 'Brand', file: 'assets/f.woff2', weight: 400, style: 'normal' }],
      },
    },
    'a font weight of 450': {
      ...base,
      assets: {
        fonts: [
          {
            family: 'Brand',
            file: 'assets/f.woff2',
            weight: 450,
            style: 'normal',
            licence: 'owned',
          },
        ],
      },
    },
    'a font family with markup': {
      ...base,
      assets: {
        fonts: [
          {
            family: '<b>x',
            file: 'assets/f.woff2',
            weight: 400,
            style: 'normal',
            licence: 'owned',
          },
        ],
      },
    },
    'an icon id that is not an icon id': {
      ...base,
      assets: { icons: [{ slot: 'brand', id: 'javascript:alert(1)' }] },
    },
    'a mapping to something that is not an alias': {
      ...base,
      mappings: { 'color.action.primary': '#fff' },
    },
    'a density that does not exist': { ...base, density: 'roomy' },
  }
  for (const [name, manifest] of Object.entries(reject)) {
    it(`rejects ${name}`, () => expect(validatePackage(manifest)).toBe(false))
  }

  it('accepts a manifest with only the required fields', () => {
    expect(validatePackage(base)).toBe(true)
  })
})

describe('theme-artifact schema', () => {
  const hash = `sha256-${'A'.repeat(43)}=`
  interface Candidate {
    revision: string
    stage: string
    vars: Record<'shared' | 'light' | 'dark', Record<string, string>>
    assets: Array<{ kind: string; path: string; hash: string; bytes: number }>
    report: Record<string, unknown>
    [key: string]: unknown
  }
  const artifact: Candidate = {
    schema: 'theme-artifact/1',
    tenantId: 'acme-co',
    name: 'Acme',
    revision: '0123456789abcdef',
    contract: '1',
    stage: 'a',
    source: { hash, dtcg: '2025.10' },
    density: 'comfortable',
    vars: {
      shared: { '--ui-radius': '0.5rem' },
      light: { '--ui-color-primary-500': 'oklch(55% 0.2 260)' },
      dark: {},
    },
    assets: [{ kind: 'logo', path: 'logo.svg', hash, bytes: 120 }],
    report: { mapped: ['color.action.primary'], defaulted: [], unknown: [], warnings: [] },
  }
  const clone = (): Candidate => structuredClone(artifact)

  it('accepts a complete artefact', () => {
    expect(validateArtifact(artifact), JSON.stringify(validateArtifact.errors)).toBe(true)
  })

  const mutate: Record<string, (a: Candidate) => void> = {
    'a revision that is not 16 hex characters': (a) => (a.revision = 'xyz'),
    'a stage that does not exist': (a) => (a.stage = 'c'),
    'an extra top-level field': (a) => Object.assign(a, { css: 'body{}' }),
    'a variable name that is not a custom property': (a) => (a.vars.shared['radius'] = '1px'),
    'a variable value with url()': (a) => (a.vars.light['--x'] = 'url(https://evil.example/x.png)'),
    'a variable value with @import': (a) => (a.vars.light['--x'] = '@import "x"'),
    'a variable value that closes the rule': (a) => (a.vars.light['--x'] = 'red}body{color:blue'),
    'a variable value with javascript:': (a) => (a.vars.light['--x'] = 'javascript:alert(1)'),
    'an asset path that climbs out': (a) => (a.assets[0]!.path = '../x.svg'),
    'an asset hash that is not sha256': (a) => (a.assets[0]!.hash = 'md5-abc'),
    'a missing report section': (a) => Reflect.deleteProperty(a.report, 'unknown'),
  }
  for (const [name, change] of Object.entries(mutate)) {
    it(`rejects ${name}`, () => {
      const a = clone()
      change(a)
      expect(validateArtifact(a)).toBe(false)
    })
  }
})
