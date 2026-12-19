import { hashTenant, privacyProblem } from './events.js'
import type { Person } from './lifecycle.js'

export const AUDIT_ACTIONS = [
  'put',
  'publish',
  'rollback',
  'check',
  'transition',
  'agent-run',
] as const
export type AuditAction = (typeof AUDIT_ACTIONS)[number]

/** `ok` happened. `refused` was not allowed (a role, a rule). `failed` was allowed and did not work. */
export const AUDIT_RESULTS = ['ok', 'refused', 'failed'] as const
export type AuditResult = (typeof AUDIT_RESULTS)[number]

export interface MappingDecision {
  id: string
  /** The path of the tenant's own token. */
  source: string
  /** The canonical path it was mapped to. */
  target: string
  decidedBy: string
}

/** What an agent run adds to the audit line: counts, hashes and cost, never the suggestions themselves. */
export interface AgentRunSummary {
  id: string
  /** `intake`, `mapping` or `report-writer`. */
  role: string
  accepted: number
  rejected: number
  needsPerson: number
  /** In the service's own cost unit. */
  cost: number
  durationMs: number
  inputHashes: string[]
  outputHash: string
  /** Tool name and version, such as `run-validation: 1.4.0`. */
  tools: Record<string, string>
  /** Why a run stopped before it finished, as a code. */
  stopReason?: string
}

/**
 * One line of the audit log. It is append only and it records failed attempts too. It names who did what to
 * which revision and on what evidence. It never holds a token value, an asset, or anything about a person
 * beyond an opaque id.
 */
export interface AuditEvent {
  /** ISO 8601, UTC. */
  time: string
  /** A salted hash, as in the theme events. The store keeps the real id in the file's path. */
  tenant: string
  revision: string
  action: AuditAction
  actor: Person
  result: AuditResult
  /** Why it was refused or failed, as a code. */
  reason?: string
  sourceHashes?: { source?: string; artifact?: string }
  mappingDecisions?: MappingDecision[]
  reportHash?: string
  /** The approver, when the action needed one. */
  approvedBy?: string
  /** Versions of the model and prompt that suggested the mappings. */
  model?: { name: string; version: string }
  prompt?: { name: string; version: string }
  /** Set on an `agent-run` line. */
  run?: AgentRunSummary
}

export type AuditFields = Omit<AuditEvent, 'time' | 'tenant'> & {
  tenantId: string
  salt: string
  now?: Date
}

const ID = /^[A-Za-z0-9._:-]{1,64}$/
const HASHLIKE = /^[A-Za-z0-9+/=_.:-]{1,80}$/

/** Builds an audit event, or throws when a field could carry something that must not be logged. */
export function makeAuditEvent(f: AuditFields): AuditEvent {
  if (!AUDIT_ACTIONS.includes(f.action)) throw new Error(`"${f.action}" is not an audit action`)
  if (!AUDIT_RESULTS.includes(f.result)) throw new Error(`"${f.result}" is not an audit result`)
  if (!ID.test(f.actor.id))
    throw new Error('An actor id is an opaque id, with no spaces and no "@"')
  if (f.reason !== undefined && !/^[a-z-]{1,40}$/.test(f.reason))
    throw new Error('An audit reason is a short code, not text')
  if (f.run) {
    const r = f.run
    if (!ID.test(r.id) || !/^[a-z-]{1,20}$/.test(r.role))
      throw new Error('A run id is an opaque id and a run role is a role name')
    if (r.stopReason !== undefined && !/^[a-z-]{1,40}$/.test(r.stopReason))
      throw new Error('A stop reason is a short code, not text')
    for (const h of [...r.inputHashes, r.outputHash])
      if (!HASHLIKE.test(h)) throw new Error('An audit hash or id has unexpected characters')
    for (const n of [r.accepted, r.rejected, r.needsPerson, r.cost, r.durationMs])
      if (!Number.isFinite(n) || n < 0) throw new Error('A run count is a number, zero or more')
  }
  for (const h of [f.sourceHashes?.source, f.sourceHashes?.artifact, f.reportHash, f.approvedBy])
    if (h !== undefined && !HASHLIKE.test(h))
      throw new Error('An audit hash or id has unexpected characters')
  const event: AuditEvent = {
    time: (f.now ?? new Date()).toISOString(),
    tenant: hashTenant(f.tenantId, f.salt),
    revision: f.revision,
    action: f.action,
    actor: { id: f.actor.id, role: f.actor.role },
    result: f.result,
    ...(f.reason !== undefined && { reason: f.reason }),
    ...(f.sourceHashes && { sourceHashes: f.sourceHashes }),
    ...(f.mappingDecisions?.length && { mappingDecisions: f.mappingDecisions }),
    ...(f.reportHash !== undefined && { reportHash: f.reportHash }),
    ...(f.approvedBy !== undefined && { approvedBy: f.approvedBy }),
    ...(f.model && { model: f.model }),
    ...(f.prompt && { prompt: f.prompt }),
    ...(f.run && { run: f.run }),
  }
  const problem = privacyProblem(event)
  if (problem) throw new Error(`Refusing to write an audit event: ${problem}`)
  return event
}
