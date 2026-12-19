import { describe, expect, it } from 'vitest'
import bloomJson from '../../theme-engine/tests/__golden__/bloom.artifact.json'
import { assertSafeVars } from '../../theme-engine/src/compile'
import { SCOPE_ID, artifactProblem, isSafeThemeVar, scopeVars } from '../src/theme/scope'
import type { ThemeArtifactLike } from '../src/theme'

const bloom = bloomJson as unknown as ThemeArtifactLike

describe('artifactProblem', () => {
  it('accepts a compiled artefact', () => {
    expect(artifactProblem(bloom)).toBeNull()
  })

  it('says what is wrong, in order', () => {
    expect(artifactProblem(null)).toBe('it is not an object')
    expect(artifactProblem('bloom')).toBe('it is not an object')
    expect(artifactProblem({})).toBe('it has no tenantId')
    expect(artifactProblem({ tenantId: 'bloom' })).toBe('its revision is not 16 hex characters')
    expect(artifactProblem({ tenantId: 'bloom', revision: 'XYZ' })).toBe(
      'its revision is not 16 hex characters',
    )
    expect(artifactProblem({ tenantId: 'bloom', revision: bloom.revision })).toBe('it has no vars')
    const vars = { shared: {}, light: {} }
    expect(artifactProblem({ tenantId: 'bloom', revision: bloom.revision, vars })).toBe(
      'vars.dark is missing',
    )
  })
})

describe('scope ids', () => {
  it('allow the same ids the engine allows for a tenant', () => {
    for (const ok of ['abc', 'bloom-scope', 'a1b', 'x'.repeat(40)])
      expect(SCOPE_ID.test(ok)).toBe(true)
    for (const bad of ['ab', '-ab', 'ab-', 'Ab1', 'a b', 'a_b', 'x'.repeat(41), '']) {
      expect(SCOPE_ID.test(bad), bad).toBe(false)
    }
  })
})

describe('scopeVars', () => {
  it('joins the shared variables with the mode ones, the mode winning', () => {
    const a: ThemeArtifactLike = {
      ...bloom,
      vars: {
        shared: { '--ui-radius': '1rem', '--ui-primary': 'var(--ui-color-primary-500)' },
        light: { '--ui-primary': 'var(--ui-color-primary-600)' },
        dark: {},
      },
    }
    expect(scopeVars(a, 'light').vars['--ui-primary']).toBe('var(--ui-color-primary-600)')
    expect(scopeVars(a, 'dark').vars['--ui-primary']).toBe('var(--ui-color-primary-500)')
    expect(scopeVars(a, 'dark').dropped).toEqual([])
  })

  it('leaves out and reports what is not safe', () => {
    const a: ThemeArtifactLike = {
      ...bloom,
      vars: {
        shared: { '--ui-radius': 'calc(1px)', '--other': '1rem', '--ui-ok': '2px' },
        light: undefined as never,
        dark: {},
      },
    }
    const r = scopeVars(a, 'light')
    expect(r.vars).toEqual({ '--ui-ok': '2px' })
    expect(r.dropped).toEqual(['--ui-radius', '--other'])
  })
})

describe('the safe variables are the ones the engine writes', () => {
  const names = [
    '--ui-radius',
    '--ui-primary',
    '--font-sans',
    '--font-mono',
    '--ui-color-primary-500',
  ]
  const values = [
    'oklch(0.639 0.137 310.575)',
    '1rem',
    '16px',
    'var(--ui-color-primary-600)',
    'Georgia, "Times New Roman", serif',
    '"Brand Sans", "Brand Sans Fallback", Arial, sans-serif',
    'red; background: url(https://evil.example/x)',
    'url(https://evil.example/x)',
    'calc(1px + 2px)',
    'expression(alert(1))',
    '</style><script>',
    'var(--other)',
    '',
  ]
  const names2 = ['--ui-evil;', 'background', '--x', '--ui-', '--UI-radius']

  it('accept and refuse the same names and values as assertSafeVars', () => {
    for (const name of [...names, ...names2]) {
      for (const value of values) {
        let engine = true
        try {
          assertSafeVars({ [name]: value })
        } catch {
          engine = false
        }
        expect(isSafeThemeVar(name, value), `${name}: ${value}`).toBe(engine)
      }
    }
  })

  it('refuses a value that is not text', () => {
    expect(isSafeThemeVar('--ui-radius', 4)).toBe(false)
  })
})
