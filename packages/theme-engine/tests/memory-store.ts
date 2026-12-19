import type { AuditEvent } from '../src/audit'
import type { ThemeArtifact } from '../src/contract'
import {
  assertStoreNames,
  checkCanary,
  movePointer,
  StoreError,
  type AssetFile,
  type Canary,
  type Pointer,
  type SetPointerOptions,
  type ThemeStore,
} from '../src/store'

/**
 * A store in memory, to show the conformance suite is not tied to files, and (with a flaw switched on) that the
 * suite notices when a store is wrong.
 */
export type Flaw =
  'overwrites' | 'no-compare' | 'forgets-audit' | 'keeps-canary' | 'accepts-missing'

export class MemoryThemeStore implements ThemeStore {
  private artifacts = new Map<string, string>()
  private files = new Map<string, Uint8Array>()
  private pointers = new Map<string, Pointer>()
  private audits = new Map<string, AuditEvent[]>()
  constructor(private flaw?: Flaw) {}

  async putArtifact(tenantId: string, artifact: ThemeArtifact, files: AssetFile[]): Promise<void> {
    assertStoreNames({ tenantId, revision: artifact.revision })
    const key = `${tenantId}/${artifact.revision}`
    const json = JSON.stringify(artifact)
    for (const f of files) {
      assertStoreNames({ name: f.name })
      const fk = `${key}/${f.name}`
      const old = this.files.get(fk)
      if (old && Buffer.compare(old, f.bytes) !== 0 && this.flaw !== 'overwrites')
        throw new StoreError('immutable', 'file changed')
      this.files.set(fk, f.bytes)
    }
    const old = this.artifacts.get(key)
    if (old !== undefined && old !== json && this.flaw !== 'overwrites')
      throw new StoreError('immutable', 'artefact changed')
    this.artifacts.set(key, json)
  }
  async getArtifact(tenantId: string, revision: string): Promise<ThemeArtifact | null> {
    assertStoreNames({ tenantId, revision })
    const j = this.artifacts.get(`${tenantId}/${revision}`)
    return j ? (JSON.parse(j) as ThemeArtifact) : null
  }
  async getAsset(tenantId: string, revision: string, name: string): Promise<Uint8Array | null> {
    assertStoreNames({ tenantId, revision, name })
    return this.files.get(`${tenantId}/${revision}/${name}`) ?? null
  }
  async getPointer(tenantId: string): Promise<Pointer | null> {
    assertStoreNames({ tenantId })
    return this.pointers.get(tenantId) ?? null
  }
  async setPointer(
    tenantId: string,
    revision: string,
    expect: string | null,
    options?: SetPointerOptions,
  ): Promise<Pointer> {
    assertStoreNames({ tenantId, revision })
    const current = this.pointers.get(tenantId) ?? null
    if (this.flaw !== 'no-compare' && (current?.revision ?? null) !== expect)
      throw new StoreError('conflict', 'stale')
    if (this.flaw !== 'accepts-missing' && !this.artifacts.has(`${tenantId}/${revision}`))
      throw new StoreError('missing-revision', 'missing')
    // The check and the write happen with no await between them, so no other call can come in between.
    const next = movePointer(current, revision, options)
    if (this.flaw === 'keeps-canary' && current?.canary) next.canary = current.canary
    this.pointers.set(tenantId, next)
    return next
  }
  async setCanary(tenantId: string, canary: Canary | null, expect: string): Promise<Pointer> {
    assertStoreNames({ tenantId })
    const current = this.pointers.get(tenantId)
    if (current?.revision !== expect) throw new StoreError('conflict', 'stale')
    if (canary) {
      checkCanary(canary, current.revision)
      if (!this.artifacts.has(`${tenantId}/${canary.revision}`))
        throw new StoreError('missing-revision', 'missing')
    }
    const { canary: _c, ...rest } = current
    void _c
    const next: Pointer = { ...rest, ...(canary && { canary }) }
    this.pointers.set(tenantId, next)
    return next
  }
  async appendAudit(tenantId: string, event: AuditEvent): Promise<void> {
    assertStoreNames({ tenantId })
    if (this.flaw === 'forgets-audit' && (this.audits.get(tenantId)?.length ?? 0) >= 5) return
    const list = this.audits.get(tenantId) ?? []
    list.push(event)
    this.audits.set(tenantId, list)
  }
  async readAudit(tenantId: string): Promise<AuditEvent[]> {
    assertStoreNames({ tenantId })
    return [...(this.audits.get(tenantId) ?? [])]
  }
}
