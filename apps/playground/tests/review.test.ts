import { describe, expect, it } from 'vitest'
import { buildCandidate } from '../src/review/pipeline'
import {
  approveConfident,
  approved,
  blockers,
  bulkTargets,
  conclude,
  createReview,
  decide,
  undecided,
  type ReviewItem,
} from '../src/review/review'

const item = (id: string, needsPerson = false): ReviewItem => ({
  id,
  sourceToken: `a.${id}`,
  canonicalTarget: `color.action.primary.${id}`,
  confidence: needsPerson ? 0.5 : 0.9,
  reason: 'Named as a colour.',
  evidence: { file: 'tokens/base.tokens.json', path: `a.${id}` },
  value: `{a.${id}}`,
  needsPerson,
  decision: 'pending',
})

describe('a review', () => {
  it('starts with nothing decided', () => {
    const s = createReview([item('50'), item('100', true)], 0)
    expect(undecided(s)).toBe(2)
    expect(approved(s)).toEqual([])
  })

  it('records a decision, and a later decision replaces it', () => {
    let s = createReview([item('50')], 0)
    s = decide(s, '50', 'approved')
    expect(approved(s)).toHaveLength(1)
    s = decide(s, '50', 'rejected')
    expect(approved(s)).toHaveLength(0)
    expect(undecided(s)).toBe(0)
  })

  it('approves the confident suggestions together and never one that needs a person', () => {
    const s = createReview([item('50'), item('100', true), item('200')], 0)
    expect(bulkTargets(s).map((i) => i.id)).toEqual(['50', '200'])
    const { state, count } = approveConfident(s)
    expect(count).toBe(2)
    expect(state.items.find((i) => i.id === '100')!.decision).toBe('pending')
    expect(approveConfident(state).count).toBe(0)
  })

  it('does not overwrite a decision made on a confident suggestion', () => {
    let s = createReview([item('50'), item('200')], 0)
    s = decide(s, '50', 'rejected')
    const { state } = approveConfident(s)
    expect(state.items.map((i) => i.decision)).toEqual(['rejected', 'approved'])
  })

  it('cannot be approved while the report has failed checks, whatever was decided', () => {
    let s = createReview([item('50')], 2)
    s = decide(s, '50', 'approved')
    expect(blockers(s)).toEqual(['report'])
    expect(conclude(s, 'approved').outcome).toBeUndefined()
  })

  it('cannot be approved while a suggestion is undecided', () => {
    const s = createReview([item('50'), item('100', true)], 0)
    expect(blockers(approveConfident(s).state)).toEqual(['undecided'])
    expect(conclude(approveConfident(s).state, 'approved').outcome).toBeUndefined()
  })

  it('can be approved when the report passes and everything has a decision', () => {
    let s = createReview([item('50'), item('100', true)], 0)
    s = decide(approveConfident(s).state, '100', 'rejected')
    expect(blockers(s)).toEqual([])
    expect(conclude(s, 'approved').outcome).toBe('approved')
  })

  it('can always ask for changes or reject, and a new decision on a suggestion clears the outcome', () => {
    let s = createReview([item('50')], 3)
    expect(conclude(s, 'changes').outcome).toBe('changes')
    expect(conclude(s, 'rejected').outcome).toBe('rejected')
    s = decide(conclude(s, 'rejected'), '50', 'approved')
    expect(s.outcome).toBeUndefined()
  })
})

describe('the candidate the screen shows', () => {
  const c = buildCandidate()

  it('comes from the engine: suggestions checked, a patch applied, the result compiled', () => {
    expect(c.items.length).toBeGreaterThan(10)
    expect(c.candidate.revision).toMatch(/^[0-9a-f]{16}$/)
    expect(c.current.revision).not.toBe(c.candidate.revision)
    expect(c.discarded).toBeUndefined()
    expect(c.files['manifest.json']).toBeDefined()
  })

  it('has a report that passes, with contrast rows in both modes', () => {
    expect(c.failedChecks).toBe(0)
    expect(new Set(c.contrast.map((r) => r.mode))).toEqual(new Set(['light', 'dark']))
  })

  it('marks the guessed scale as needing a person, and the confident ones as not', () => {
    expect(c.items.some((i) => i.needsPerson)).toBe(true)
    expect(c.items.some((i) => !i.needsPerson)).toBe(true)
    for (const i of c.items) expect(i.evidence.file).toBe('tokens/base.tokens.json')
  })

  it('is the same every time', () => {
    expect(buildCandidate().candidate.revision).toBe(c.candidate.revision)
  })
})
