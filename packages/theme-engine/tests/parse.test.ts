import { describe, expect, it } from 'vitest'
import { parse, PARSE_LIMITS } from '../src/parse'
import { pack, primary, srgb } from './helpers'

const codes = (r: ReturnType<typeof parse>) => r.problems.map((p) => p.code)

describe('manifest', () => {
  it('reports a missing manifest, bad JSON, a wrong format and schema violations', () => {
    expect(codes(parse({}))).toEqual(['file-missing'])
    expect(codes(parse({ 'manifest.json': '{ nope' }))).toEqual(['json-invalid'])
    expect(codes(parse(pack({}, { dtcg: '2024.1' })))).toEqual(['dtcg-version-unsupported'])
    const r = parse(pack({}, { tenantId: 'X', density: 'wide' }))
    expect(codes(r)).toEqual(['manifest-invalid', 'manifest-invalid'])
    expect(r.theme).toBeUndefined()
  })

  it('names the missing field', () => {
    const files = pack({})
    const m = JSON.parse(files['manifest.json'] as string)
    delete m.tenantId
    const r = parse({ ...files, 'manifest.json': JSON.stringify(m) })
    expect(r.problems[0]?.message).toContain('tenantId is required')
  })

  it('treats a package with no token files as valid', () => {
    const r = parse({
      'manifest.json': JSON.stringify({
        schema: 'theme-package/1',
        tenantId: 'empty-one',
        name: 'x',
        dtcg: '2025.10',
      }),
    })
    expect(r.problems).toEqual([])
    expect(r.theme?.tokens).toEqual([])
  })
})

describe('token files', () => {
  it('reports a missing file, a file that is too large and bad JSON with its line', () => {
    expect(
      codes(parse(pack({}, {}, {}) && { 'manifest.json': pack({})['manifest.json'] as string })),
    ).toEqual(['file-missing'])
    const big = pack(
      {},
      {},
      { 'tokens/base.tokens.json': ' '.repeat(PARSE_LIMITS.maxFileBytes + 1) },
    )
    expect(codes(parse(big))).toEqual(['file-too-large'])
    const bad = parse(pack({}, {}, { 'tokens/base.tokens.json': '{\n  "a": 1,\n  "b": }\n' }))
    expect(bad.problems[0]).toMatchObject({ code: 'json-invalid', file: 'tokens/base.tokens.json' })
    // Newer parsers do not say where the error is, so the line is only there when the message gives it.
    expect(bad.problems[0]?.line === undefined || bad.problems[0].line > 0).toBe(true)
  })

  it('refuses a file that is not an object, and groups that are not objects', () => {
    expect(codes(parse(pack([])))).toEqual(['token-value-invalid'])
    const r = parse(pack({ color: { $type: 'color', stray: 5 } }))
    expect(codes(r)).toEqual(['token-value-invalid'])
  })

  it('stops at the nesting limit and says so once', () => {
    let deep: Record<string, unknown> = { $value: 1, $type: 'number' }
    for (let i = 0; i < PARSE_LIMITS.maxDepth + 3; i++) deep = { a: deep }
    const r = parse(pack(deep))
    expect(codes(r).filter((c) => c === 'nesting-too-deep')).toHaveLength(1)
  })

  it('inherits a type from a group and keeps the line of each token', () => {
    const r = parse(pack({ color: { $type: 'color', brand: { $value: srgb('#112233') } } }))
    const t = r.theme?.tokens[0]
    expect(t).toMatchObject({ path: 'color.brand', type: 'color', mode: 'base' })
    expect(t?.line).toBe(1)
    expect(r.theme?.resolved.light.get('color.brand')?.type).toBe('color')
  })

  it('lets a mode file override the base file', () => {
    const files = pack(
      primary(srgb('#112233')),
      { tokens: { base: 'tokens/base.tokens.json', dark: 'tokens/dark.tokens.json' } },
      {
        'tokens/dark.tokens.json': JSON.stringify(primary(srgb('#445566'))),
      },
    )
    const r = parse(files)
    expect(
      (r.theme?.resolved.light.get('color.action.primary')?.value as { hex: string }).hex,
    ).toBe('#112233')
    expect((r.theme?.resolved.dark.get('color.action.primary')?.value as { hex: string }).hex).toBe(
      '#445566',
    )
  })
})

describe('types and values', () => {
  it('rejects a type that is not DTCG and a token with no type', () => {
    expect(codes(parse(pack({ a: { $type: 'gradientx', $value: 1 } })))).toEqual([
      'token-type-unknown',
    ])
    expect(parse(pack({ a: { $value: 1 } })).problems[0]?.message).toContain('has no type')
  })

  it('checks the value of every type it knows', () => {
    const bad = {
      c: { $type: 'color', $value: 'nope' },
      cs: { $type: 'color', $value: { colorSpace: 'cmyk', components: [0, 0, 0] } },
      d: { $type: 'dimension', $value: 4 },
      f: { $type: 'fontFamily', $value: [] },
      w: { $type: 'fontWeight', $value: 'bold' },
      n: { $type: 'number', $value: '1' },
      b: { $type: 'cubicBezier', $value: [1, 2] },
      s: { $type: 'shadow', $value: null },
    }
    const r = parse(pack(bad))
    expect(r.problems.map((p) => p.path).sort()).toEqual(['b', 'c', 'cs', 'd', 'f', 'n', 's', 'w'])
    expect(codes(r).every((c) => c === 'token-value-invalid')).toBe(true)
  })

  it('accepts good values of each type', () => {
    const good = {
      c: { $type: 'color', $value: srgb('#abcdef') },
      d: { $type: 'dimension', $value: { value: 4, unit: 'px' } },
      f: { $type: 'fontFamily', $value: 'Inter' },
      g: { $type: 'fontFamily', $value: ['Inter', 'serif'] },
      w: { $type: 'fontWeight', $value: 600 },
      b: { $type: 'cubicBezier', $value: [0.1, 0.2, 0.3, 0.4] },
      t: { $type: 'duration', $value: { value: 200, unit: 'ms' } },
      s: { $type: 'shadow', $value: { offsetX: 1 } },
    }
    expect(parse(pack(good)).problems).toEqual([])
  })

  it('reads a hex string with a warning and keeps going', () => {
    const r = parse(pack({ c: { $type: 'color', $value: '#abcdef' } }))
    expect(r.problems).toEqual([
      expect.objectContaining({ code: 'color-hex-string', severity: 'warning' }),
    ])
    expect((r.theme?.resolved.light.get('c')?.value as { colorSpace: string }).colorSpace).toBe(
      'srgb',
    )
  })
})

describe('aliases', () => {
  it('follows a chain and takes the type from the target', () => {
    const r = parse(
      pack({ a: { $type: 'number', $value: 1 }, b: { $value: '{a}' }, c: { $value: '{b}' } }),
    )
    expect(r.problems).toEqual([])
    expect(r.theme?.resolved.light.get('c')).toMatchObject({
      type: 'number',
      value: 1,
      aliasOf: 'b',
    })
  })

  it('reports a missing target once even though it is found in both modes', () => {
    const r = parse(pack({ a: { $type: 'number', $value: '{nowhere}' } }))
    expect(codes(r)).toEqual(['alias-missing'])
  })

  it('reports a circle once with the whole chain, and a token that points at itself', () => {
    const r = parse(
      pack({
        $type: 'number',
        a: { $value: '{b}' },
        b: { $value: '{c}' },
        c: { $value: '{a}' },
        s: { $value: '{s}' },
      }),
    )
    const cycles = r.problems.filter((p) => p.code === 'alias-cycle')
    expect(cycles).toHaveLength(2)
    expect(cycles[0]?.message).toMatch(
      /\{a\}.*\{b\}.*\{c\}|\{b\}.*\{c\}.*\{a\}|\{c\}.*\{a\}.*\{b\}/,
    )
  })

  it('reports an alias to a token that itself failed once, not again', () => {
    const r = parse(pack({ bad: { $type: 'number', $value: 'x' }, ref: { $value: '{bad}' } }))
    expect(r.problems.map((p) => p.code)).toEqual(['token-value-invalid'])
  })

  it('keeps $extensions on the token', () => {
    const r = parse(
      pack({ a: { $type: 'number', $value: 1, $extensions: { 'com.example': { note: 'kept' } } } }),
    )
    expect(r.theme?.tokens[0]?.extensions).toEqual({ 'com.example': { note: 'kept' } })
  })

  it('gives the same source hash for the same files and a different one when a file changes', () => {
    const a = parse(pack(primary(srgb('#112233')))).theme?.sourceHash
    const b = parse(pack(primary(srgb('#112233')))).theme?.sourceHash
    const c = parse(pack(primary(srgb('#112234')))).theme?.sourceHash
    expect(a).toBe(b)
    expect(a).not.toBe(c)
    expect(a).toMatch(/^sha256-/)
  })
})
