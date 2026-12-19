import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ERROR_CODES } from '../src/codes'
import { describe as say, MESSAGE_CODES, problem, severityOf } from '../src/messages'
import { artifactSchema, canonicalRequired, packageSchema } from '../src/generated/schemas'
import curves from '../src/curves.json'
import { readJson, schemasDir } from './helpers'

const sample = {
  reason: 'it is wrong',
  file: 'tokens/base.tokens.json',
  limit: '1 MB',
  found: '1',
  expected: '2025.10',
  path: 'a.b',
  type: 'color',
  target: 't',
  chain: '{a} to {b}',
  what: 'neutral colours',
  value: '40px',
  max: 16,
  use: 'Primary text',
  ratio: '2.10',
  mode: 'light',
  needed: 4.5,
  shades: '600',
  names: 'info',
  degrees: 10,
  family: 'Comic Sans',
  size: '13.2',
  name: 'logo.svg',
  slot: 'brand',
  slots: 'assistant, brand',
  id: 'i-lucide-star',
  collections: 'lucide',
  declared: 'image/png',
}

describe('messages', () => {
  it('follow the writing rules: sentence case, calm, one full stop', () => {
    for (const code of MESSAGE_CODES) {
      const text = say(code, sample)
      expect(text, code).toMatch(/^[A-Z]/)
      expect(text, code).not.toContain('!')
      expect(text, code).toMatch(/\.$/)
      expect(text, code).not.toMatch(/\.\.|undefined|\{\{/)
    }
  })

  it('exist for every code the engine produces in this release', () => {
    for (const code of [
      'manifest-invalid',
      'file-missing',
      'json-invalid',
      'alias-cycle',
      'alias-missing',
      'contrast-too-low',
      'hue-too-close',
      'policy-stage',
      'radius-out-of-range',
      'palette-not-monotonic',
      'palette-out-of-gamut',
      'font-family-not-approved',
      'required-token-invalid',
      'token-type-unknown',
      'token-value-invalid',
    ] as const)
      expect(MESSAGE_CODES).toContain(code)
  })

  it('give a plain fallback for a code with no text yet, and set the severity', () => {
    expect(say('target-size')).toBe('Problem found (target-size).')
    expect(severityOf('token-unused')).toBe('warning')
    expect(problem('alias-missing', { path: 'a', target: 'b' }).severity).toBe('error')
    expect(ERROR_CODES.length).toBeGreaterThan(MESSAGE_CODES.length)
  })
})

describe('generated files are current', () => {
  it('src/generated/schemas.ts matches the schema files', () => {
    expect(packageSchema).toEqual(readJson(join(schemasDir, 'theme-package.schema.json')))
    expect(artifactSchema).toEqual(readJson(join(schemasDir, 'theme-artifact.schema.json')))
    expect(canonicalRequired).toEqual(readJson(join(schemasDir, 'canonical-required.json')))
  })

  it('the curves cover the eleven shades', () => {
    expect(readFileSync(join(__dirname, '..', 'src', 'curves.json'), 'utf8')).toContain(
      '"palettes": 26',
    )
    expect(curves.shades).toHaveLength(11)
  })
})
