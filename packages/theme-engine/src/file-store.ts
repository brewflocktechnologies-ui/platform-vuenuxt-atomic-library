import { randomBytes } from 'node:crypto'
import {
  appendFile,
  link,
  mkdir,
  readFile,
  readdir,
  rename,
  rmdir,
  stat,
  unlink,
  writeFile,
} from 'node:fs/promises'
import { dirname, join, resolve, sep } from 'node:path'
import type { AuditEvent } from './audit.js'
import type { ThemeArtifact } from './contract.js'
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
} from './store.js'

const isMissing = (e: unknown): boolean => (e as { code?: string }).code === 'ENOENT'
const isExists = (e: unknown): boolean => (e as { code?: string }).code === 'EEXIST'
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/**
 * A theme store in a folder, for the fixture app, CI and a first deployment on one machine.
 *
 *   <root>/<tenant>/pointer.json                 the pointer and its history
 *   <root>/<tenant>/last-known-good.json         the newest earlier revision, for the Nuxt module's fallback
 *   <root>/<tenant>/revisions/<revision>.json    the artefact
 *   <root>/<tenant>/files/<revision>/<name>      its stored files
 *   <root>/<tenant>/audit.jsonl                  the audit log, one JSON object a line
 *
 * Files are written to a temporary name and put in place with a hard link, which fails when the name is taken.
 * So a reader sees a whole file or none, and a revision cannot be replaced. The pointer changes under a lock
 * folder, so two processes cannot both win a compare and set.
 */
export class FileThemeStore implements ThemeStore {
  constructor(readonly root: string) {}

  private dir(tenantId: string): string {
    assertStoreNames({ tenantId })
    return join(this.root, tenantId)
  }

  /** A path under a tenant folder. The names were checked already; this also holds the result inside the root. */
  private inside(tenantId: string, ...parts: string[]): string {
    const root = resolve(this.root)
    const full = resolve(this.dir(tenantId), ...parts)
    if (!full.startsWith(root + sep))
      throw new StoreError('invalid-name', `Path leaves the store: ${parts.join('/')}`)
    return full
  }

  /** Writes a file that must not exist yet. Returns false when it exists with other bytes. */
  private async writeOnce(path: string, bytes: Uint8Array | string): Promise<boolean> {
    await mkdir(dirname(path), { recursive: true })
    const tmp = `${path}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`
    await writeFile(tmp, bytes)
    try {
      await link(tmp, path)
      return true
    } catch (e) {
      if (!isExists(e)) throw e
      const existing = await readFile(path)
      const same = Buffer.compare(existing, Buffer.from(bytes)) === 0
      return same
    } finally {
      await unlink(tmp).catch(() => undefined)
    }
  }

  /** Replaces a file in one step. For the pointer, which has to change. */
  private async replace(path: string, text: string): Promise<void> {
    await mkdir(dirname(path), { recursive: true })
    const tmp = `${path}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`
    await writeFile(tmp, text)
    await rename(tmp, path)
  }

  async putArtifact(tenantId: string, artifact: ThemeArtifact, files: AssetFile[]): Promise<void> {
    const dir = this.dir(tenantId)
    assertStoreNames({ revision: artifact.revision })
    if (artifact.tenantId !== tenantId)
      throw new StoreError('invalid-name', 'The artefact belongs to another tenant.')
    // The files go first: an artefact that can be read always has its files.
    for (const f of files) {
      assertStoreNames({ name: f.name })
      if (!(await this.writeOnce(join(dir, 'files', artifact.revision, f.name), f.bytes)))
        throw new StoreError(
          'immutable',
          `A stored file ${f.name} already exists with other bytes.`,
        )
    }
    if (
      !(await this.writeOnce(
        join(dir, 'revisions', `${artifact.revision}.json`),
        JSON.stringify(artifact),
      ))
    )
      throw new StoreError(
        'immutable',
        `Revision ${artifact.revision} already exists with other content.`,
      )
  }

  async getArtifact(tenantId: string, revision: string): Promise<ThemeArtifact | null> {
    assertStoreNames({ revision })
    try {
      return JSON.parse(
        await readFile(this.inside(tenantId, 'revisions', `${revision}.json`), 'utf8'),
      ) as ThemeArtifact
    } catch (e) {
      if (isMissing(e)) return null
      throw e
    }
  }

  async getAsset(tenantId: string, revision: string, name: string): Promise<Uint8Array | null> {
    assertStoreNames({ revision, name })
    try {
      return new Uint8Array(await readFile(this.inside(tenantId, 'files', revision, name)))
    } catch (e) {
      if (isMissing(e)) return null
      throw e
    }
  }

  async getPointer(tenantId: string): Promise<Pointer | null> {
    try {
      const p = JSON.parse(
        await readFile(join(this.dir(tenantId), 'pointer.json'), 'utf8'),
      ) as Pointer
      return { ...p, previous: p.previous ?? [] }
    } catch (e) {
      if (isMissing(e)) return null
      throw e
    }
  }

  private async withPointerLock<T>(tenantId: string, work: () => Promise<T>): Promise<T> {
    const lock = join(this.dir(tenantId), 'pointer.lock')
    await mkdir(dirname(lock), { recursive: true })
    for (let attempt = 0; ; attempt++) {
      try {
        await mkdir(lock)
        break
      } catch (e) {
        if (!isExists(e)) throw e
        // A lock older than 30 seconds belongs to a process that died.
        const age = await stat(lock).then(
          (s) => Date.now() - s.mtimeMs,
          () => 0,
        )
        if (age > 30_000) await rmdir(lock).catch(() => undefined)
        else if (attempt > 400) throw new Error('The pointer is locked by another process.')
        else await sleep(5 + Math.floor(Math.random() * 10))
      }
    }
    try {
      return await work()
    } finally {
      await rmdir(lock).catch(() => undefined)
    }
  }

  private async writePointer(tenantId: string, pointer: Pointer): Promise<void> {
    const dir = this.dir(tenantId)
    await this.replace(join(dir, 'pointer.json'), JSON.stringify(pointer))
    // What the Nuxt module falls back to when the current revision is bad.
    const lkg = pointer.previous[0]
    if (lkg)
      await this.replace(join(dir, 'last-known-good.json'), JSON.stringify({ revision: lkg }))
  }

  async setPointer(
    tenantId: string,
    revision: string,
    expect: string | null,
    options?: SetPointerOptions,
  ): Promise<Pointer> {
    assertStoreNames({ revision })
    return this.withPointerLock(tenantId, async () => {
      const current = await this.getPointer(tenantId)
      if ((current?.revision ?? null) !== expect)
        throw new StoreError(
          'conflict',
          `The pointer is at ${current?.revision ?? 'nothing'}, not ${expect ?? 'nothing'}.`,
        )
      if (!(await this.getArtifact(tenantId, revision)))
        throw new StoreError('missing-revision', `Revision ${revision} is not stored.`)
      const next = movePointer(current, revision, options)
      await this.writePointer(tenantId, next)
      return next
    })
  }

  async setCanary(tenantId: string, canary: Canary | null, expect: string): Promise<Pointer> {
    return this.withPointerLock(tenantId, async () => {
      const current = await this.getPointer(tenantId)
      if (current?.revision !== expect)
        throw new StoreError(
          'conflict',
          `The pointer is at ${current?.revision ?? 'nothing'}, not ${expect}.`,
        )
      if (canary) {
        checkCanary(canary, current.revision)
        if (!(await this.getArtifact(tenantId, canary.revision)))
          throw new StoreError('missing-revision', `Revision ${canary.revision} is not stored.`)
      }
      const { canary: _old, ...rest } = current
      void _old
      const next: Pointer = {
        ...rest,
        ...(canary && { canary }),
        updatedAt: new Date().toISOString(),
      }
      await this.writePointer(tenantId, next)
      return next
    })
  }

  async appendAudit(tenantId: string, event: AuditEvent): Promise<void> {
    const file = join(this.dir(tenantId), 'audit.jsonl')
    await mkdir(dirname(file), { recursive: true })
    await appendFile(file, `${JSON.stringify(event)}\n`)
  }

  async readAudit(tenantId: string): Promise<AuditEvent[]> {
    let text: string
    try {
      text = await readFile(join(this.dir(tenantId), 'audit.jsonl'), 'utf8')
    } catch (e) {
      if (isMissing(e)) return []
      throw e
    }
    const lines = text.split('\n').filter(Boolean)
    const out: AuditEvent[] = []
    lines.forEach((line, i) => {
      try {
        out.push(JSON.parse(line) as AuditEvent)
      } catch {
        // Only the last line can be half written (a crash while appending). Anything else is damage.
        if (i !== lines.length - 1) throw new Error(`The audit log has a damaged line (${i + 1}).`)
      }
    })
    return out
  }

  /** The tenants that have anything stored. For the command line and the drill. */
  async tenants(): Promise<string[]> {
    try {
      return (await readdir(this.root))
        .filter((n) => /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(n))
        .sort()
    } catch (e) {
      if (isMissing(e)) return []
      throw e
    }
  }
}
