import type { AuditEvent } from './audit.js'
import type { ThemeArtifact } from './contract.js'
import { sha256Hex } from './sha256.js'

/** A stored file of a theme: `name` is its stored name (`<16 hex>.<ext>`, as in the artefact's `assets`). */
export interface AssetFile {
  name: string
  bytes: Uint8Array
}

/**
 * Where a tenant's theme points. `revision` is what is served. `previous` is what was served before, newest
 * first, kept for rollback. `canary` sends a small share of sessions to another revision.
 */
export interface Pointer {
  revision: string
  previous: string[]
  canary?: Canary
  /** ISO 8601, UTC. */
  updatedAt?: string
}

export interface Canary {
  revision: string
  /** 1 to 50. The share of sessions that get the canary revision. */
  percent: number
}

export const KEEP_PREVIOUS = 10
export const CANARY_MAX_PERCENT = 50

export type StoreErrorCode =
  'immutable' | 'conflict' | 'missing-revision' | 'invalid-name' | 'invalid-canary'

export class StoreError extends Error {
  readonly code: StoreErrorCode
  constructor(code: StoreErrorCode, message: string) {
    super(message)
    this.name = 'StoreError'
    this.code = code
  }
}

export interface SetPointerOptions {
  /** How many earlier revisions to keep. Default 10. */
  keep?: number
  /** Do not keep the revision being replaced. Used by rollback, so a bad revision is not a rollback target. */
  discardCurrent?: boolean
}

/**
 * Where a theme service keeps themes. Every method must behave as the conformance suite says
 * (`storeConformance`): a production store runs the same suite as the reference store.
 */
export interface ThemeStore {
  /** Write once. The same bytes again do nothing. Different bytes under the same revision throw `immutable`. */
  putArtifact(tenantId: string, artifact: ThemeArtifact, files: AssetFile[]): Promise<void>
  /** The stored artefact, or null. Never a partly written one. */
  getArtifact(tenantId: string, revision: string): Promise<ThemeArtifact | null>
  getAsset(tenantId: string, revision: string, name: string): Promise<Uint8Array | null>
  getPointer(tenantId: string): Promise<Pointer | null>
  /**
   * Compare and set. Succeeds only when the current revision is `expect` (null when there is no pointer yet),
   * otherwise throws `conflict`. The revision must be stored (`missing-revision`). Returns the new pointer.
   */
  setPointer(
    tenantId: string,
    revision: string,
    expect: string | null,
    options?: SetPointerOptions,
  ): Promise<Pointer>
  /** Set or clear the canary, when the current revision is `expect`. */
  setCanary(tenantId: string, canary: Canary | null, expect: string): Promise<Pointer>
  /** Append only. Nothing in the store changes or removes a line. */
  appendAudit(tenantId: string, event: AuditEvent): Promise<void>
  readAudit(tenantId: string): Promise<AuditEvent[]>
}

export const TENANT_ID = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/
export const REVISION_ID = /^[0-9a-f]{16}$/
export const STORED_NAME = /^[0-9a-f]{16}\.[a-z0-9]{2,5}$/

/** Throws `invalid-name` for an id that could escape a folder or a key. Stores call this before using a name. */
export function assertStoreNames(parts: {
  tenantId?: string
  revision?: string
  name?: string
}): void {
  if (parts.tenantId !== undefined && !TENANT_ID.test(parts.tenantId))
    throw new StoreError('invalid-name', 'That is not a tenant id.')
  if (parts.revision !== undefined && !REVISION_ID.test(parts.revision))
    throw new StoreError('invalid-name', 'That is not a revision.')
  if (parts.name !== undefined && !STORED_NAME.test(parts.name))
    throw new StoreError('invalid-name', 'That is not a stored file name.')
}

/** The pointer after moving to `revision`. Shared by stores so they agree on the history. */
export function movePointer(
  current: Pointer | null,
  revision: string,
  options: SetPointerOptions = {},
  now: Date = new Date(),
): Pointer {
  const keep = options.keep ?? KEEP_PREVIOUS
  const before = current ? (options.discardCurrent ? [] : [current.revision]) : []
  const previous = [...before, ...(current?.previous ?? [])]
    .filter((r, i, all) => r !== revision && all.indexOf(r) === i)
    .slice(0, keep)
  // Moving the pointer ends any canary: a new publish or a rollback is the whole answer.
  return { revision, previous, updatedAt: now.toISOString() }
}

export function checkCanary(canary: Canary, current: string): void {
  if (!REVISION_ID.test(canary.revision))
    throw new StoreError('invalid-canary', 'A canary needs a revision.')
  if (canary.revision === current)
    throw new StoreError('invalid-canary', 'The canary is the revision already served.')
  if (
    !Number.isInteger(canary.percent) ||
    canary.percent < 1 ||
    canary.percent > CANARY_MAX_PERCENT
  )
    throw new StoreError(
      'invalid-canary',
      `A canary share is a whole number from 1 to ${CANARY_MAX_PERCENT}.`,
    )
}

/**
 * Which revision a session gets. The choice depends only on the session id and the tenant, so one session sees
 * one revision for as long as the pointer is the same. Use a session id, never a user id.
 */
export function pickRevision(tenantId: string, pointer: Pointer, sessionId: string): string {
  const c = pointer.canary
  if (!c) return pointer.revision
  const bucket = parseInt(sha256Hex(`${tenantId}:${sessionId}`).slice(0, 8), 16) % 100
  return bucket < c.percent ? c.revision : pointer.revision
}
