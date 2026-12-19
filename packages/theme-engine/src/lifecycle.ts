import type { LifecycleState } from './contract.js'
import { authorize, isRole, type Role } from './roles.js'

/**
 * The life of one revision of a tenant's theme, as a pure function. The service stores the result. Nothing here
 * reads a clock, a file or a network.
 *
 *   draft -> parsed -> mapped -> policy-checked -> previewed -> approved -> published -> monitored -> deprecated
 *
 * `mapped` may be skipped when a tenant uses the canonical names already. An artefact that changes after
 * `policy-checked` goes back to `parsed`, and its approval is gone.
 */
export const NEXT: Readonly<Record<LifecycleState, readonly LifecycleState[]>> = {
  draft: ['parsed'],
  parsed: ['mapped', 'policy-checked'],
  mapped: ['policy-checked'],
  'policy-checked': ['previewed'],
  previewed: ['approved'],
  approved: ['published'],
  published: ['monitored', 'deprecated'],
  monitored: ['deprecated'],
  deprecated: [],
}

export interface Person {
  /** An opaque id, never a name or an email address. */
  id: string
  role: Role
}

/** What the last validation said, and which artefact it was about. */
export interface ValidationRecord {
  passed: boolean
  /** The revision (content hash) that was validated. */
  revision: string
  reportHash: string
}

export interface LifecycleRecord {
  state: LifecycleState
  /** The artefact revision this record is about. Empty until the first compile. */
  revision?: string
  /** A tenant marked high risk needs a second person at each gate. */
  highRisk: boolean
  submittedBy?: string
  validation?: ValidationRecord
  approval?: { by: string; revision: string }
  publishedBy?: string
}

export type LifecycleEvent =
  | {
      type: 'move'
      to: LifecycleState
      actor: Person
      revision?: string
      validation?: ValidationRecord
    }
  /** The artefact was compiled again. A new revision starts again at `parsed`. */
  | { type: 'artifact-changed'; actor: Person; revision: string }

export type LifecycleErrorCode =
  | 'not-allowed'
  | 'wrong-role'
  | 'not-validated'
  | 'validation-stale'
  | 'not-approved'
  | 'same-person'
  | 'wrong-revision'

export interface LifecycleError {
  code: LifecycleErrorCode
  message: string
}

export type LifecycleResult =
  { ok: true; record: LifecycleRecord } | { ok: false; error: LifecycleError }

const fail = (code: LifecycleErrorCode, message: string): LifecycleResult => ({
  ok: false,
  error: { code, message },
})

export const newRecord = (highRisk = false): LifecycleRecord => ({ state: 'draft', highRisk })

/** Moves a record by one event, or says why it may not move. The input record is never changed. */
export function next(record: LifecycleRecord, event: LifecycleEvent): LifecycleResult {
  if (!isRole(event.actor.role)) return fail('wrong-role', `"${event.actor.role}" is not a role.`)

  if (event.type === 'artifact-changed') {
    if (
      record.state === 'published' ||
      record.state === 'monitored' ||
      record.state === 'deprecated'
    )
      return fail(
        'not-allowed',
        'A published revision never changes. Compile a new one, which starts its own record.',
      )
    // The new content starts again at `parsed`. What was said about the old content no longer holds.
    return {
      ok: true,
      record: {
        state: 'parsed',
        revision: event.revision,
        highRisk: record.highRisk,
        submittedBy: record.submittedBy ?? event.actor.id,
      },
    }
  }

  const to = event.to
  if (!NEXT[record.state].includes(to))
    return fail('not-allowed', `A theme in "${record.state}" cannot move to "${to}".`)
  if (!authorize(event.actor.role, { transition: to }))
    return fail('wrong-role', `The role "${event.actor.role}" may not move a theme to "${to}".`)

  const revision = event.revision ?? record.revision
  if (to !== 'parsed' && record.revision && revision !== record.revision)
    return fail(
      'wrong-revision',
      `This record is about revision ${record.revision}, not ${revision}.`,
    )

  const base: LifecycleRecord = { ...record, state: to, ...(revision && { revision }) }
  switch (to) {
    case 'parsed':
      return { ok: true, record: { ...base, submittedBy: event.actor.id } }
    case 'policy-checked': {
      const v = event.validation
      if (!v?.passed)
        return fail(
          'not-validated',
          'A theme needs a passing validation report to be policy-checked.',
        )
      if (v.revision !== base.revision)
        return fail(
          'validation-stale',
          'The validation report is about another revision of this theme.',
        )
      return { ok: true, record: { ...base, validation: v } }
    }
    case 'approved': {
      if (record.highRisk && event.actor.id === record.submittedBy)
        return fail(
          'same-person',
          'For a high risk tenant, the person who submitted a theme may not approve it.',
        )
      return {
        ok: true,
        record: { ...base, approval: { by: event.actor.id, revision: base.revision as string } },
      }
    }
    case 'published': {
      if (!record.approval || record.approval.revision !== base.revision)
        return fail(
          'not-approved',
          'A theme can be published only when this exact revision was approved.',
        )
      if (record.highRisk && event.actor.id === record.approval.by)
        return fail(
          'same-person',
          'For a high risk tenant, the person who approved a theme may not publish it.',
        )
      return { ok: true, record: { ...base, publishedBy: event.actor.id } }
    }
    default:
      return { ok: true, record: base }
  }
}
