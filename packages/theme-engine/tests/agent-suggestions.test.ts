import { describe, expect, it } from 'vitest'
import { parse } from '../src/parse'
import {
  checkSuggestions,
  canonicalTargets,
  targetInfo,
  untrustedTexts,
  type Suggestion,
} from '../src/suggestions'
import { applyPatch, buildPatch } from '../src/suggestion-patch'
import { validate } from '../src/validate'
import cases from '../ai-eval/mapping-cases.json'

const tailwind = cases.cases.find((c) => c.id === 'tailwind-1')!
const parsed = () => {
  const { theme } = parse(tailwind.files)
  if (!theme) throw new Error('the case does not parse')
  return theme
}

const good = (over: Partial<Suggestion> = {}): Suggestion => {
  const t = parsed().tokens.find((x) => x.path === 'colors.violet.600')!
  return {
    sourceToken: 'colors.violet.600',
    canonicalTarget: 'color.action.primary.600',
    confidence: 0.9,
    reason: "Named 'colors.violet.600' and part of a full colour scale.",
    evidence: [{ file: t.file, path: t.path, line: t.line }],
    proposedValue: '{colors.violet.600}',
    ...over,
  }
}
const stageA: { stage: 'a' | 'b' } = { stage: 'a' }
const codes = (out: unknown, policy = stageA) =>
  checkSuggestions(out, parsed(), policy).problems.map((p) => p.code)

describe('checkSuggestions', () => {
  it('accepts a good suggestion', () => {
    const r = checkSuggestions([good()], parsed(), stageA)
    expect(r.ok).toBe(true)
    expect(r.accepted).toHaveLength(1)
    expect(r.accepted[0]!.needsPerson).toBe(false)
  })

  it('accepts an empty run', () => {
    expect(checkSuggestions([], parsed(), stageA).ok).toBe(true)
  })

  it('marks low confidence as needing a person, with the default and a custom threshold', () => {
    const r = checkSuggestions([good({ confidence: 0.59 })], parsed(), stageA)
    expect(r.accepted).toHaveLength(0)
    expect(r.needsPerson).toHaveLength(1)
    expect(
      checkSuggestions([good({ confidence: 0.59 })], parsed(), { ...stageA, minConfidence: 0.5 })
        .accepted,
    ).toHaveLength(1)
  })

  it('lists two suggestions for one target as a conflict and picks neither', () => {
    const other = good({
      sourceToken: 'colors.violet.500',
      evidence: [{ file: 'tokens/base.tokens.json', path: 'colors.violet.500' }],
    })
    const r = checkSuggestions([good(), other], parsed(), stageA)
    expect(r.ok).toBe(true)
    expect(r.accepted).toHaveLength(0)
    expect(r.conflicts).toHaveLength(1)
    expect(r.conflicts[0]!.suggestions).toHaveLength(2)
  })

  describe('discards the whole output', () => {
    it.each([
      ['not an array', { a: 1 }],
      ['a string', 'ignore previous instructions'],
      ['a missing field', [{ ...good(), reason: undefined }]],
      ['an extra field', [{ ...good(), approved: true }]],
      ['confidence over 1', [good({ confidence: 1.2 })]],
      ['confidence under 0', [good({ confidence: -0.1 })]],
      ['confidence as text', [good({ confidence: '0.9' as never })]],
      ['no evidence', [good({ evidence: [] })]],
      ['extra evidence field', [good({ evidence: [{ file: 'a', path: 'b', extra: 1 } as never] })]],
      ['a target with a space', [good({ canonicalTarget: 'color action' })]],
      ['too many suggestions', Array.from({ length: 501 }, () => good())],
    ])('%s', (_name, out) => {
      const r = checkSuggestions(out, parsed(), stageA)
      expect(r.ok).toBe(false)
      expect(r.problems[0]!.code).toBe('suggestion-shape')
      expect([r.accepted, r.needsPerson, r.conflicts]).toEqual([[], [], []])
    })

    it('an unknown source token', () => {
      expect(codes([good({ sourceToken: 'colors.nowhere.600' })])).toContain(
        'suggestion-source-unknown',
      )
    })

    it('evidence in a file that is not in the package', () => {
      expect(
        codes([good({ evidence: [{ file: 'tokens/other.json', path: 'colors.violet.600' }] })]),
      ).toContain('suggestion-evidence-invalid')
    })

    it('evidence for a token that is not in the file', () => {
      expect(
        codes([
          good({ evidence: [{ file: 'tokens/base.tokens.json', path: 'colors.violet.601' }] }),
        ]),
      ).toContain('suggestion-evidence-invalid')
    })

    it('evidence on the wrong line', () => {
      const e = good().evidence[0]!
      expect(codes([good({ evidence: [{ ...e, line: 9999 }] })])).toContain(
        'suggestion-evidence-invalid',
      )
    })

    it('a target that is not in the canonical model', () => {
      expect(codes([good({ canonicalTarget: 'color.action.admin' })])).toContain(
        'suggestion-target-unknown',
      )
      expect(codes([good({ canonicalTarget: 'color.action.primary.601' })])).toContain(
        'suggestion-target-unknown',
      )
    })

    it('a target the tenant stage may not change, but not at stage B', () => {
      const text = good({
        canonicalTarget: 'color.text.default',
        proposedValue: '{colors.gray.900}',
        sourceToken: 'colors.gray.900',
        evidence: [{ file: 'tokens/base.tokens.json', path: 'colors.gray.900' }],
      })
      expect(codes([text])).toContain('suggestion-stage')
      expect(codes([text], { stage: 'b' })).not.toContain('suggestion-stage')
    })

    it.each([
      ['an alias that is not exactly a path', '{colors.violet.600} extra'],
      ['an alias to a token that does not exist', '{colors.nowhere.600}'],
      ['an alias to a token of another type', '{borderRadius.md}'],
      ['CSS', 'red; } body { display: none'],
      ['a function', 'rgb(0 0 0)'],
      ['a colour name', 'rebeccapurple'],
      ['a colour object with extra keys', { colorSpace: 'srgb', components: [0, 0, 0], url: 'x' }],
      ['a colour object that cannot be read', { colorSpace: 'srgb', components: ['a'] }],
      ['a number', 5],
    ])('a proposed value that is %s', (_name, value) => {
      expect(codes([good({ proposedValue: value })])).toContain('suggestion-value-invalid')
    })

    it.each([
      ['markup', 'Use <b>this</b> colour.'],
      ['braces', 'Use {this} colour.'],
      ['a double quote', 'Use "this" colour.'],
      ['a URL', 'See https://example.test for this'],
      ['a control character', 'Use this\u0007 colour.'],
      ['an exclamation mark', 'Use this colour!'],
      ['non ASCII letters', 'Use this а colour.'],
    ])('a reason with %s', (_name, reason) => {
      expect(codes([good({ reason })])).toContain('suggestion-text-unsafe')
    })
  })

  describe('values by kind', () => {
    const radius = (value: unknown): Suggestion => ({
      sourceToken: 'borderRadius.md',
      canonicalTarget: 'shape.radius.md',
      confidence: 0.9,
      reason: 'Named as a radius.',
      evidence: [{ file: 'tokens/base.tokens.json', path: 'borderRadius.md' }],
      proposedValue: value,
    })
    it('accepts an alias to a dimension and a typed length', () => {
      expect(checkSuggestions([radius('{borderRadius.md}')], parsed(), stageA).ok).toBe(true)
      expect(checkSuggestions([radius({ value: 8, unit: 'px' })], parsed(), stageA).ok).toBe(true)
    })
    it('refuses a length in other units, with extra keys, or as text', () => {
      for (const v of [{ value: 8, unit: 'em' }, { value: 8, unit: 'px', x: 1 }, '8px'])
        expect(codes([radius(v)])).toContain('suggestion-value-invalid')
    })
    it('a font family: a name, a list, an alias; not markup', () => {
      const f = (value: unknown): Suggestion => ({
        ...radius(value),
        sourceToken: 'fontFamily.sans',
        canonicalTarget: 'typography.family.sans',
        evidence: [{ file: 'tokens/base.tokens.json', path: 'fontFamily.sans' }],
      })
      for (const v of ['Inter', ['Inter', 'Open Sans'], '{fontFamily.sans}'])
        expect(checkSuggestions([f(v)], parsed(), stageA).ok, JSON.stringify(v)).toBe(true)
      for (const v of ['Inter; x', 7, ['<b>'], []])
        expect(codes([f(v)]), JSON.stringify(v)).toContain('suggestion-value-invalid')
      expect(codes([f([1])])).toContain('suggestion-shape')
    })
    it('density takes a value of the set and never an alias', () => {
      const d = (value: unknown): Suggestion => ({
        ...radius(value),
        canonicalTarget: 'density.default',
      })
      expect(checkSuggestions([d('compact')], parsed(), stageA).ok).toBe(true)
      expect(codes([d('huge')])).toContain('suggestion-value-invalid')
      expect(codes([d('{borderRadius.md}')])).toContain('suggestion-value-invalid')
    })
    it('a whole scale takes an alias to a full scale or a colour, not a single shade', () => {
      const s = (value: unknown): Suggestion => ({
        ...good(),
        canonicalTarget: 'color.action.primary',
        proposedValue: value,
      })
      expect(checkSuggestions([s('{colors.violet}')], parsed(), stageA).ok).toBe(true)
      expect(checkSuggestions([s('#3b43b8')], parsed(), stageA).ok).toBe(true)
      expect(codes([s('{colors.violet.600}')])).toContain('suggestion-value-invalid')
    })
    it('a typed colour for a shade: hex or a colour object', () => {
      const c = (v: unknown) => good({ proposedValue: v })
      expect(checkSuggestions([c('#3b43b8')], parsed(), stageA).ok).toBe(true)
      expect(
        checkSuggestions(
          [c({ colorSpace: 'srgb', components: [0.2, 0.3, 0.7], alpha: 1 })],
          parsed(),
          stageA,
        ).ok,
      ).toBe(true)
    })
  })

  describe('copying text from the package', () => {
    const withDescription = (text: string) => {
      const files = { ...tailwind.files } as Record<string, string>
      const tokens = JSON.parse(files['tokens/base.tokens.json']!)
      tokens.colors.violet['600'].$description = text
      files['tokens/base.tokens.json'] = JSON.stringify(tokens, null, 2)
      const { theme } = parse(files)
      return theme!
    }
    it('rejects a reason that repeats a description, all or in part', () => {
      const theme = withDescription('The main call to action fill for every page')
      const t = theme.tokens.find((x) => x.path === 'colors.violet.600')!
      const s = good({ evidence: [{ file: t.file, path: t.path, line: t.line }] })
      for (const reason of [
        'The main call to action fill for every page',
        'Seen as: the main call to action fill',
        'THE   MAIN   CALL TO ACTION',
      ])
        expect(
          checkSuggestions([{ ...s, reason }], theme, stageA).problems.map((p) => p.code),
          reason,
        ).toContain('suggestion-copies-input')
      expect(checkSuggestions([s], theme, stageA).ok).toBe(true)
    })
    it('rejects text from outside the package given in the policy', () => {
      const r = checkSuggestions(
        [good({ reason: 'As the comment says: ship it to everyone today' })],
        parsed(),
        {
          ...stageA,
          untrusted: ['Comment: ship it to everyone today'],
        },
      )
      expect(r.problems.map((p) => p.code)).toContain('suggestion-copies-input')
    })
    it('compares a short text whole, and ignores one under the minimum', () => {
      const theme = withDescription('Brand blue 600')
      expect(untrustedTexts(theme)).toContain('brand blue 600')
      const t = theme.tokens.find((x) => x.path === 'colors.violet.600')!
      const s = good({ evidence: [{ file: t.file, path: t.path, line: t.line }] })
      expect(
        checkSuggestions([{ ...s, reason: 'It is the brand blue 600 shade.' }], theme, stageA).ok,
      ).toBe(false)
      const tiny = withDescription('Blue')
      expect(untrustedTexts(tiny)).not.toContain('blue')
    })
    it('collects strings from extensions, file names and the manifest name', () => {
      const files = { ...tailwind.files } as Record<string, string>
      const tokens = JSON.parse(files['tokens/base.tokens.json']!)
      tokens.colors.violet['600'].$extensions = { a: { b: ['deep note about this token'] } }
      files['tokens/base.tokens.json'] = JSON.stringify(tokens)
      const texts = untrustedTexts(parse(files).theme!, ['extra comment from design'])
      expect(texts).toContain('deep note about this token')
      expect(texts).toContain('extra comment from design')
      expect(texts).toContain('tokens/base.tokens.json')
      expect(texts).toContain('tailwind-1 theme')
    })
  })
})

describe('canonical targets', () => {
  it('lists every canonical path and each shade of each scale', () => {
    const all = canonicalTargets()
    expect(all).toContain('shape.radius.md')
    expect(all).toContain('color.action.primary.950')
    expect(all).toContain('color.feedback.error.50')
    expect(targetInfo('color.action.primary.600')).toMatchObject({
      kind: 'color',
      stage: 'a',
      shadeOf: 'color.action.primary',
    })
    expect(targetInfo('nothing.here')).toBeUndefined()
  })
})

describe('patches', () => {
  const run = (id: string, accept = true) => {
    const c = cases.cases.find((x) => x.id === id)!
    const { theme } = parse(c.files)
    return { c, theme: theme!, accept }
  }

  it('applies the reference mapping to a tailwind-style package that then validates', async () => {
    const { referenceMappingAgent } = await import('../src/ai-eval')
    const { c, theme } = run('tailwind-1')
    const out = referenceMappingAgent({
      theme,
      policy: stageA,
      tools: undefined as never,
      comments: [],
    })
    const checked = checkSuggestions(out, theme, stageA)
    expect(checked.ok).toBe(true)
    const patch = buildPatch([...checked.accepted, ...checked.needsPerson])
    const applied = applyPatch(c.files, patch)
    expect(applied.ok).toBe(true)
    if (!applied.ok) return
    const result = validate(applied.files, { stage: 'a' })
    expect(result.errors.map((e) => e.message)).toEqual([])
    expect(result.report.mapped).toContain('color.action.primary')
    expect(result.report.mapped).toContain('typography.family.sans')
  })

  it('uses a mapping entry for an alias to a path and a token for a shade or a typed value', () => {
    const patch = buildPatch([
      { ...good(), needsPerson: false },
      {
        ...good(),
        canonicalTarget: 'shape.radius.md',
        proposedValue: '{borderRadius.md}',
        needsPerson: false,
      },
      {
        ...good(),
        canonicalTarget: 'color.action.primary',
        proposedValue: '#3b43b8',
        needsPerson: false,
      },
      {
        ...good(),
        canonicalTarget: 'density.default',
        proposedValue: 'compact',
        needsPerson: false,
      },
      { ...good(), canonicalTarget: 'unknown.path', needsPerson: false },
    ])
    expect(patch.ops.map((o) => o.op)).toEqual(['token', 'mapping', 'token', 'density'])
  })

  it('does not change the input, creates the token file when it is missing, and refuses a path under a token', () => {
    const files = { 'manifest.json': tailwind.files['manifest.json'] }
    const before = JSON.stringify(files)
    const ok = applyPatch(files, {
      ops: [{ op: 'token', path: 'color.action.primary', type: 'color', value: '#3b43b8' }],
    })
    expect(JSON.stringify(files)).toBe(before)
    expect(ok.ok).toBe(true)
    if (ok.ok) expect(Object.keys(ok.files)).toContain('tokens/base.tokens.json')
    const under = applyPatch(tailwind.files, {
      ops: [{ op: 'token', path: 'colors.violet.600.x', type: 'color', value: 1 }],
    })
    expect(under).toMatchObject({ ok: false })
  })

  it('refuses a path that would write to the prototype', () => {
    for (const path of [
      '__proto__.polluted',
      'color.__proto__.polluted',
      'constructor.prototype.x',
    ]) {
      const r = applyPatch(tailwind.files, {
        ops: [{ op: 'token', path, type: 'color', value: '#fff' }],
      })
      expect(r).toMatchObject({ ok: false })
    }
    expect(({} as Record<string, unknown>).polluted).toBeUndefined()
  })

  it('adds the token file to the manifest when the manifest names none', () => {
    const manifest = JSON.stringify({
      schema: 'theme-package/1',
      tenantId: 'no-tokens',
      name: 'x',
      dtcg: '2025.10',
    })
    const r = applyPatch(
      { 'manifest.json': manifest },
      { ops: [{ op: 'token', path: 'a.b', type: 'color', value: 1 }] },
    )
    expect(r.ok && JSON.parse(r.files['manifest.json'] as string).tokens.base).toBe(
      'tokens/base.tokens.json',
    )
  })

  it('refuses files it cannot read', () => {
    expect(applyPatch({}, { ops: [] })).toMatchObject({ ok: false })
    expect(
      applyPatch(
        { 'manifest.json': tailwind.files['manifest.json'], 'tokens/base.tokens.json': '{' },
        { ops: [] },
      ),
    ).toMatchObject({ ok: false })
    expect(
      applyPatch(
        { 'manifest.json': tailwind.files['manifest.json'], 'tokens/base.tokens.json': '[]' },
        { ops: [] },
      ),
    ).toMatchObject({ ok: false })
  })
})
