import { describe, expect, it } from 'vitest'
import { ASSET_LIMITS, CONTRACT, ERROR_CODES, LIFECYCLE, cacheIdentity, isErrorCode } from '../src'
import { main } from '../src/cli'

describe('contract', () => {
  it('pins the formats this release understands', () => {
    expect(CONTRACT).toEqual({
      package: 'theme-package/1',
      artifact: 'theme-artifact/1',
      canonical: '1',
      dtcg: '2025.10',
    })
  })

  it('has the lifecycle in the order the RFC lists it', () => {
    expect(LIFECYCLE).toEqual([
      'draft',
      'parsed',
      'mapped',
      'policy-checked',
      'previewed',
      'approved',
      'published',
      'monitored',
      'deprecated',
    ])
  })

  it('builds the cache identity from tenant, revision, mode and asset version', () => {
    expect(cacheIdentity({ tenantId: 'acme', revision: 'abc123' }, 'dark', 'v7')).toBe(
      'acme.abc123.dark.v7',
    )
  })

  it('has unique, kebab-case error codes', () => {
    expect(new Set(ERROR_CODES).size).toBe(ERROR_CODES.length)
    for (const code of ERROR_CODES) expect(code).toMatch(/^[a-z]+(-[a-z0-9]+)*$/)
    expect(isErrorCode('alias-cycle')).toBe(true)
    expect(isErrorCode('made-up')).toBe(false)
  })

  it('keeps asset limits consistent', () => {
    expect(
      ASSET_LIMITS.archive.maxExpandedBytes / ASSET_LIMITS.archive.maxCompressedBytes,
    ).toBeGreaterThan(ASSET_LIMITS.archive.maxRatio / 10)
    expect(ASSET_LIMITS.font.formats).toEqual(['font/woff2'])
    expect(ASSET_LIMITS.favicon.maxBytes).toBeLessThan(ASSET_LIMITS.logo.maxBytes)
  })
})

describe('command line', () => {
  const run = async (...args: string[]) => {
    const lines: string[] = []
    const code = await main(args, (t) => lines.push(t))
    return { code, text: lines.join('\n') }
  }

  it('prints help and exits 0', async () => {
    for (const args of [[], ['--help'], ['-h']]) {
      const { code, text } = await run(...args)
      expect(code).toBe(0)
      expect(text).toContain('Usage:')
    }
  })

  it('prints the contract versions', async () => {
    const { code, text } = await run('--version')
    expect(code).toBe(0)
    expect(text).toBe('theme-package/1 theme-artifact/1 canonical-1 dtcg-2025.10')
  })

  it('exits 2 for a command it does not know', async () => {
    const { code, text } = await run('frobnicate')
    expect(code).toBe(2)
    expect(text).toContain('Unknown command "frobnicate"')
  })
})
