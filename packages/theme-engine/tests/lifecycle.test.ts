import { describe, expect, it } from 'vitest'
import {
  LIFECYCLE,
  NEXT,
  newRecord,
  next,
  type LifecycleEvent,
  type LifecycleRecord,
  type Person,
} from '../src/index'

const alice: Person = { id: 'alice', role: 'submitter' }
const mia: Person = { id: 'mia', role: 'mapper' }
const bob: Person = { id: 'bob', role: 'approver' }
const pat: Person = { id: 'pat', role: 'publisher' }
const R1 = '1111111111111111'
const R2 = '2222222222222222'
const passed = { passed: true, revision: R1, reportHash: 'abc' }

const must = (record: LifecycleRecord, event: LifecycleEvent): LifecycleRecord => {
  const r = next(record, event)
  if (!r.ok) throw new Error(`${r.error.code}: ${r.error.message}`)
  return r.record
}

/** A record taken along the whole road to `approved`. */
function approved(highRisk = false, approver: Person = bob): LifecycleRecord {
  let r = newRecord(highRisk)
  r = must(r, { type: 'move', to: 'parsed', actor: alice, revision: R1 })
  r = must(r, { type: 'move', to: 'mapped', actor: mia })
  r = must(r, { type: 'move', to: 'policy-checked', actor: alice, validation: passed })
  r = must(r, { type: 'move', to: 'previewed', actor: alice })
  return must(r, { type: 'move', to: 'approved', actor: approver })
}

describe('the lifecycle table', () => {
  it('lists every state, and each next state is a state', () => {
    expect(Object.keys(NEXT).sort()).toEqual([...LIFECYCLE].sort())
    for (const to of Object.values(NEXT).flat()) expect(LIFECYCLE).toContain(to)
  })

  it('goes from a draft to deprecated along the listed road', () => {
    let r = approved()
    r = must(r, { type: 'move', to: 'published', actor: pat })
    r = must(r, { type: 'move', to: 'monitored', actor: pat })
    r = must(r, { type: 'move', to: 'deprecated', actor: pat })
    expect(r.state).toBe('deprecated')
  })

  it('may skip `mapped` for a tenant that uses the canonical names', () => {
    let r = must(newRecord(), { type: 'move', to: 'parsed', actor: alice, revision: R1 })
    r = must(r, { type: 'move', to: 'policy-checked', actor: alice, validation: passed })
    expect(r.state).toBe('policy-checked')
  })

  it('has no way out of deprecated', () => {
    expect(NEXT.deprecated).toEqual([])
  })

  it.each(
    LIFECYCLE.flatMap((from) =>
      LIFECYCLE.filter((to) => !NEXT[from].includes(to)).map((to) => [from, to] as const),
    ),
  )('refuses %s -> %s', (from, to) => {
    const r = next(
      { ...newRecord(), state: from, revision: R1 },
      { type: 'move', to, actor: pat, revision: R1 },
    )
    expect(r).toMatchObject({ ok: false, error: { code: 'not-allowed' } })
  })
})

describe('who may move a theme', () => {
  it('refuses a role that may not make the move', () => {
    let r = must(newRecord(), { type: 'move', to: 'parsed', actor: alice, revision: R1 })
    r = must(r, { type: 'move', to: 'policy-checked', actor: alice, validation: passed })
    r = must(r, { type: 'move', to: 'previewed', actor: alice })
    expect(next(r, { type: 'move', to: 'approved', actor: alice })).toMatchObject({
      error: { code: 'wrong-role' },
    })
    expect(next(r, { type: 'move', to: 'approved', actor: pat })).toMatchObject({
      error: { code: 'wrong-role' },
    })
  })

  it('refuses a submitter who tries to publish', () => {
    expect(next(approved(), { type: 'move', to: 'published', actor: alice })).toMatchObject({
      error: { code: 'wrong-role' },
    })
  })

  it('refuses a name that is not a role', () => {
    const odd = { id: 'x', role: 'admin' } as unknown as Person
    expect(next(newRecord(), { type: 'move', to: 'parsed', actor: odd })).toMatchObject({
      error: { code: 'wrong-role' },
    })
  })
})

describe('the rules at each gate', () => {
  it('policy-checked needs a passing validation report', () => {
    const r = must(newRecord(), { type: 'move', to: 'parsed', actor: alice, revision: R1 })
    expect(next(r, { type: 'move', to: 'policy-checked', actor: alice })).toMatchObject({
      error: { code: 'not-validated' },
    })
    expect(
      next(r, {
        type: 'move',
        to: 'policy-checked',
        actor: alice,
        validation: { ...passed, passed: false },
      }),
    ).toMatchObject({ error: { code: 'not-validated' } })
  })

  it('policy-checked refuses a report about another revision', () => {
    const r = must(newRecord(), { type: 'move', to: 'parsed', actor: alice, revision: R1 })
    expect(
      next(r, {
        type: 'move',
        to: 'policy-checked',
        actor: alice,
        validation: { ...passed, revision: R2 },
      }),
    ).toMatchObject({ error: { code: 'validation-stale' } })
  })

  it('refuses to move a record to a revision it is not about', () => {
    const r = must(newRecord(), { type: 'move', to: 'parsed', actor: alice, revision: R1 })
    expect(
      next(r, {
        type: 'move',
        to: 'policy-checked',
        actor: alice,
        revision: R2,
        validation: passed,
      }),
    ).toMatchObject({
      error: { code: 'wrong-revision' },
    })
  })

  it('changing the artefact after policy-checked sends it back to parsed and removes the approval', () => {
    const before = approved()
    expect(before.approval).toBeDefined()
    const after = must(before, { type: 'artifact-changed', actor: alice, revision: R2 })
    expect(after).toMatchObject({ state: 'parsed', revision: R2 })
    expect(after.approval).toBeUndefined()
    expect(after.validation).toBeUndefined()
    expect(next(after, { type: 'move', to: 'published', actor: pat })).toMatchObject({ ok: false })
  })

  it('a published revision never changes', () => {
    const published = must(approved(), { type: 'move', to: 'published', actor: pat })
    expect(next(published, { type: 'artifact-changed', actor: alice, revision: R2 })).toMatchObject(
      {
        error: { code: 'not-allowed' },
      },
    )
  })

  it('publishing needs the approval of this exact revision', () => {
    const r = approved()
    const stale: LifecycleRecord = { ...r, approval: { by: 'bob', revision: R2 } }
    expect(next(stale, { type: 'move', to: 'published', actor: pat })).toMatchObject({
      error: { code: 'not-approved' },
    })
    const none: LifecycleRecord = { ...r, approval: undefined }
    expect(next(none, { type: 'move', to: 'published', actor: pat })).toMatchObject({
      error: { code: 'not-approved' },
    })
  })

  it('does not change the record it is given', () => {
    const r = approved()
    const copy = JSON.stringify(r)
    next(r, { type: 'move', to: 'published', actor: pat })
    expect(JSON.stringify(r)).toBe(copy)
  })
})

describe('a high risk tenant needs a second person', () => {
  it('the submitter may not approve', () => {
    let r = newRecord(true)
    r = must(r, { type: 'move', to: 'parsed', actor: alice, revision: R1 })
    r = must(r, { type: 'move', to: 'policy-checked', actor: alice, validation: passed })
    r = must(r, { type: 'move', to: 'previewed', actor: alice })
    const sameId: Person = { id: 'alice', role: 'approver' }
    expect(next(r, { type: 'move', to: 'approved', actor: sameId })).toMatchObject({
      error: { code: 'same-person' },
    })
  })

  it('the approver may not publish', () => {
    const r = approved(true, bob)
    const sameId: Person = { id: 'bob', role: 'publisher' }
    expect(next(r, { type: 'move', to: 'published', actor: sameId })).toMatchObject({
      error: { code: 'same-person' },
    })
    expect(next(r, { type: 'move', to: 'published', actor: pat })).toMatchObject({ ok: true })
  })

  it('a tenant that is not high risk may use the same person', () => {
    let r = newRecord(false)
    r = must(r, { type: 'move', to: 'parsed', actor: alice, revision: R1 })
    r = must(r, { type: 'move', to: 'policy-checked', actor: alice, validation: passed })
    r = must(r, { type: 'move', to: 'previewed', actor: alice })
    expect(
      next(r, { type: 'move', to: 'approved', actor: { id: 'alice', role: 'approver' } }),
    ).toMatchObject({ ok: true })
  })
})
