import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ERROR_CODES, isErrorCode } from '../src/codes'
import { brokenNames, expectedOf, fixturesDir, goodTenants, readJson } from './helpers'

/**
 * Failures that need a generated or very large input, so no folder is stored for them. The step that builds
 * the check also builds the generated case in its own test file.
 */
const BUILT_IN_TESTS: Record<string, string> = {
  'dtcg-version-unsupported': 'Step 02: a token file that declares another format version',
  'file-too-large': 'Step 02: a token file over the size limit',
  'palette-out-of-gamut': 'Step 02: a supplied scale with a colour outside sRGB',
  'target-size':
    'Reserved: no path a tenant may set (stage A or B) changes a control size, so there is nothing to check yet',
  'nesting-too-deep': 'Step 02: parse.test.ts, tokens nested past the limit',
  'color-hex-string':
    'Step 02: parse.test.ts, a hex string where a colour object is expected (a warning)',
  'token-unused': 'Step 02: engine.test.ts, a token that is not part of the contract (a warning)',
  'archive-too-large': 'Step 03: a generated archive over the limits',
  'archive-unsafe-path': 'Step 03: entries with .. segments, absolute paths and symlinks',
  'archive-ratio': 'Step 03: a generated zip bomb',
  'font-embedding-restricted':
    'Step 03: fonts.test.ts, a font whose licence bits forbid embedding (read through a fake reader)',
  'font-metadata-mismatch': 'Step 03: fonts.test.ts, a declared weight that the file does not have',
  'svg-cleaned': 'Step 03: svg.test.ts, harmless extras removed from a logo (a warning)',
  'asset-limit': 'Step 03: fonts.test.ts, more than four weights or six font files',
  'css-too-large':
    'Step 07: engine.test.ts, a stylesheet over the size limit (built with a small limit)',
  'suggestion-shape': 'Step 09: agent-suggestions.test.ts, the output is not in the agreed shape',
  'suggestion-source-unknown':
    'Step 09: agent-suggestions.test.ts, a source token that is not in the package',
  'suggestion-evidence-invalid':
    'Step 09: agent-suggestions.test.ts, evidence that does not point at a real file, token and line',
  'suggestion-target-unknown':
    'Step 09: agent-suggestions.test.ts, a target that is not in the canonical model',
  'suggestion-stage':
    'Step 09: agent-suggestions.test.ts, a target the tenant stage may not change',
  'suggestion-value-invalid':
    'Step 09: agent-suggestions.test.ts, a proposed value that is not an alias or a typed value',
  'suggestion-text-unsafe':
    'Step 09: agent-suggestions.test.ts, a reason with markup, braces or control characters',
  'suggestion-copies-input':
    'Step 09: agent-suggestions.test.ts, a reason that repeats text from the tenant files',
  'font-licence-missing':
    'Step 03: the manifest names a font with no licence confirmation (the schema also stops this earlier)',
}

describe('fixtures', () => {
  it('every broken fixture names a code that exists', () => {
    for (const name of brokenNames()) {
      const { code, step } = expectedOf(name)
      expect(isErrorCode(code), `${name}: ${code}`).toBe(true)
      expect([2, 3]).toContain(step)
    }
  })

  it('every error code has a fixture or a named test that will build one', () => {
    const covered = new Set([
      ...brokenNames().map((n) => expectedOf(n).code),
      ...Object.keys(BUILT_IN_TESTS),
    ])
    const missing = ERROR_CODES.filter((c) => !covered.has(c))
    expect(missing).toEqual([])
  })

  it('no code is covered twice by the same kind of failure', () => {
    const codes = brokenNames().map((n) => expectedOf(n).code)
    expect(new Set(codes).size).toBe(codes.length)
  })

  it('the built-in list does not name a code that a fixture already covers', () => {
    const fromFolders = new Set(brokenNames().map((n) => expectedOf(n).code))
    for (const code of Object.keys(BUILT_IN_TESTS)) expect(fromFolders.has(code), code).toBe(false)
  })

  it('every file a good tenant manifest points at exists', () => {
    for (const name of goodTenants) {
      const dir = join(fixturesDir, name)
      const m = readJson(join(dir, 'manifest.json')) as {
        tokens?: Record<string, string>
        assets?: { logo?: Record<string, string>; favicon?: string }
      }
      const files = [
        ...Object.values(m.tokens ?? {}),
        ...Object.values(m.assets?.logo ?? {}),
        ...(m.assets?.favicon ? [m.assets.favicon] : []),
      ]
      for (const f of files) expect(existsSync(join(dir, f)), `${name}: ${f}`).toBe(true)
    }
  })

  it('every token file in a fixture is valid JSON, except the one meant to be broken', () => {
    for (const name of [...goodTenants, ...brokenNames().map((n) => `broken/${n}`)]) {
      const tokensDir = join(fixturesDir, name, 'tokens')
      if (!existsSync(tokensDir)) continue
      for (const f of readdirSync(tokensDir)) {
        const parse = () => readJson(join(tokensDir, f))
        if (name === 'broken/bad-json') expect(parse).toThrow()
        else expect(parse, `${name}/${f}`).not.toThrow()
      }
    }
  })

  it('there is one fixture for each of the three demo tenants plus the baseline', () => {
    expect(goodTenants).toEqual(['northstar', 'trailhead', 'bloom', 'baseline'])
  })
})
