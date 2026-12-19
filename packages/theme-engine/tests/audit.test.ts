import { describe, expect, it } from 'vitest'
import { hashTenant, makeAuditEvent, type AuditFields } from '../src/index'

const base: AuditFields = {
  tenantId: 'northstar',
  salt: 's3cret',
  revision: '1111111111111111',
  action: 'publish',
  actor: { id: 'user-42', role: 'publisher' },
  result: 'ok',
  now: new Date('2026-12-19T10:00:00Z'),
}

describe('audit events', () => {
  it('names the time, a hashed tenant, the revision, the action, the actor and the result', () => {
    expect(makeAuditEvent(base)).toEqual({
      time: '2026-12-19T10:00:00.000Z',
      tenant: hashTenant('northstar', 's3cret'),
      revision: '1111111111111111',
      action: 'publish',
      actor: { id: 'user-42', role: 'publisher' },
      result: 'ok',
    })
  })

  it('never holds the tenant id', () => {
    expect(JSON.stringify(makeAuditEvent(base))).not.toContain('northstar')
  })

  it('records a refusal with a reason code', () => {
    const e = makeAuditEvent({ ...base, result: 'refused', reason: 'unauthorized' })
    expect(e).toMatchObject({ result: 'refused', reason: 'unauthorized' })
  })

  it('carries the evidence: hashes, mapping decisions, the approver, model and prompt versions', () => {
    const e = makeAuditEvent({
      ...base,
      sourceHashes: { source: 'sha256-AAAA', artifact: base.revision },
      reportHash: 'abcdef0123456789',
      approvedBy: 'user-7',
      mappingDecisions: [
        { id: 'm1', source: 'brand.main', target: 'color.action.primary', decidedBy: 'user-9' },
      ],
      model: { name: 'mapper', version: '2' },
      prompt: { name: 'map-tokens', version: '5' },
    })
    expect(e.mappingDecisions).toHaveLength(1)
    expect(e.model).toEqual({ name: 'mapper', version: '2' })
  })

  it.each([
    [
      'an email address as an actor id',
      { actor: { id: 'ana@example.com', role: 'publisher' as const } },
    ],
    ['a name with a space', { actor: { id: 'Ana Smith', role: 'publisher' as const } }],
    ['free text as a reason', { reason: 'The colour #ff0000 was wrong' }],
    ['a reason with capitals', { reason: 'Unauthorized' }],
    ['a hash with a space', { reportHash: 'not a hash' }],
    ['an unknown action', { action: 'delete' as never }],
    ['an unknown result', { result: 'maybe' as never }],
  ])('refuses %s', (_name, change) => {
    expect(() => makeAuditEvent({ ...base, ...change })).toThrow()
  })

  it('refuses a mapping decision that carries a colour value', () => {
    expect(() =>
      makeAuditEvent({
        ...base,
        mappingDecisions: [
          { id: 'm1', source: '#ff0000', target: 'color.action.primary', decidedBy: 'user-9' },
        ],
      }),
    ).toThrow(/hex colour/)
  })

  it('uses the current time when none is given', () => {
    const { now: _now, ...rest } = base
    void _now
    expect(Date.now() - Date.parse(makeAuditEvent(rest).time)).toBeLessThan(5000)
  })
})
