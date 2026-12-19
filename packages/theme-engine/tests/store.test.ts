import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { compile } from '../src/compile'
import { presetPackage } from '../src/preset'
import { FileThemeStore } from '../src/node'
import { movePointer, pickRevision, storeConformance, StoreError, type Pointer } from '../src/index'
import { MemoryThemeStore, type Flaw } from './memory-store'

const folders: string[] = []
afterEach(() => {
  for (const f of folders.splice(0)) rmSync(f, { recursive: true, force: true })
})
const tmp = () => {
  const d = mkdtempSync(join(tmpdir(), 'theme-store-'))
  folders.push(d)
  return d
}

describe('the file store passes the conformance suite', () => {
  for (const c of storeConformance(async () => ({ store: new FileThemeStore(tmp()) })))
    it(c.name, c.run)
})

describe('the memory store passes the same suite', () => {
  for (const c of storeConformance(async () => ({ store: new MemoryThemeStore() })))
    it(c.name, c.run)
})

describe('the suite notices a store that is wrong', () => {
  const failing = (flaw: Flaw) =>
    Promise.all(
      storeConformance(async () => ({ store: new MemoryThemeStore(flaw) })).map(async (c) => {
        try {
          await c.run()
          return null
        } catch {
          return c.name
        }
      }),
    ).then((names) => names.filter(Boolean))

  it('a store that replaces a revision', async () => {
    expect(await failing('overwrites')).toEqual(
      expect.arrayContaining([
        'a revision cannot be replaced with other content',
        'stored files round trip, and cannot be replaced',
      ]),
    )
  })
  it('a store that does not compare before setting the pointer', async () => {
    expect(await failing('no-compare')).toEqual(
      expect.arrayContaining([
        'the pointer changes only when the expected revision is current',
        'of many writers with the same expectation, exactly one wins',
      ]),
    )
  })
  it('a store that points at a revision it does not have', async () => {
    expect(await failing('accepts-missing')).toContain(
      'a pointer cannot point at a revision that is not stored',
    )
  })
  it('a store that loses audit lines', async () => {
    expect(await failing('forgets-audit')).toContain(
      'the audit log only grows, in order, and keeps every line of concurrent appends',
    )
  })
  it('a store that keeps a canary after the pointer moves', async () => {
    expect(await failing('keeps-canary')).toContain(
      'a canary is set, cleared and ended by the next move',
    )
  })
})

describe('the file store on disk', () => {
  const sample = () => {
    const r = compile(presetPackage('indigo', 'disk-test'))
    if (!r.ok) throw new Error('did not compile')
    return r.artifact
  }

  it('leaves no temporary files behind, and a stray one is never read as an artefact', async () => {
    const root = tmp()
    const store = new FileThemeStore(root)
    const a = sample()
    await store.putArtifact('disk-test', a, [])
    // A crash while writing leaves a partial file under a temporary name. It must not be taken for a revision.
    writeFileSync(
      join(root, 'disk-test', 'revisions', `${a.revision.replace(/.$/, '0')}.json.1.ab.tmp`),
      '{"par',
    )
    expect(
      readdirSync(join(root, 'disk-test', 'revisions')).filter((n) => !n.endsWith('.tmp')),
    ).toEqual([`${a.revision}.json`])
    expect(await store.getArtifact('disk-test', a.revision.replace(/.$/, '0'))).toBeNull()
  })

  it('writes the pointer and the last known good revision where the Nuxt module reads them', async () => {
    const root = tmp()
    const store = new FileThemeStore(root)
    const a = sample()
    const b = (() => {
      const r = compile(presetPackage('violet', 'disk-test'))
      if (!r.ok) throw new Error('did not compile')
      return r.artifact
    })()
    await store.putArtifact('disk-test', a, [])
    await store.putArtifact('disk-test', b, [])
    await store.setPointer('disk-test', a.revision, null)
    await store.setPointer('disk-test', b.revision, a.revision)
    const read = (f: string) => JSON.parse(readFileSync(join(root, 'disk-test', f), 'utf8'))
    expect(read('pointer.json').revision).toBe(b.revision)
    expect(read('last-known-good.json')).toEqual({ revision: a.revision })
  })

  it('reads an audit log whose last line was cut short, and refuses one with a damaged middle', async () => {
    const root = tmp()
    const store = new FileThemeStore(root)
    mkdirSync(join(root, 'disk-test'), { recursive: true })
    const good = JSON.stringify({ time: 't', action: 'put' })
    writeFileSync(join(root, 'disk-test', 'audit.jsonl'), `${good}\n${good}\n{"time":"half`)
    expect(await store.readAudit('disk-test')).toHaveLength(2)
    writeFileSync(join(root, 'disk-test', 'audit.jsonl'), `${good}\n{"broken\n${good}\n`)
    await expect(store.readAudit('disk-test')).rejects.toThrow(/damaged line \(2\)/)
  })

  it('lists tenants that have a folder, and none for a missing root', async () => {
    const root = tmp()
    const store = new FileThemeStore(root)
    expect(await store.tenants()).toEqual([])
    await store.putArtifact('disk-test', sample(), [])
    expect(await store.tenants()).toEqual(['disk-test'])
    expect(await new FileThemeStore(join(root, 'nothing')).tenants()).toEqual([])
  })

  it("refuses a tenant that is not the artefact's own", async () => {
    const store = new FileThemeStore(tmp())
    await expect(store.putArtifact('other-tenant', sample(), [])).rejects.toThrow(StoreError)
  })

  it('breaks a lock left by a process that died', async () => {
    const root = tmp()
    const store = new FileThemeStore(root)
    const a = sample()
    await store.putArtifact('disk-test', a, [])
    const lock = join(root, 'disk-test', 'pointer.lock')
    mkdirSync(lock)
    const old = new Date(Date.now() - 60_000)
    utimesSync(lock, old, old)
    await expect(store.setPointer('disk-test', a.revision, null)).resolves.toMatchObject({
      revision: a.revision,
    })
  })
})

describe('pointer history', () => {
  const at = new Date('2026-01-01T00:00:00Z')
  const R = (n: number) => String(n).padStart(16, '0')
  it('moves forward, newest first, without repeats', () => {
    let p: Pointer | null = null
    for (const n of [1, 2, 3, 2]) p = movePointer(p, R(n), {}, at)
    expect(p).toEqual({ revision: R(2), previous: [R(3), R(1)], updatedAt: at.toISOString() })
  })
  it('keeps at most `keep`', () => {
    let p: Pointer | null = null
    for (let n = 1; n <= 20; n++) p = movePointer(p, R(n), { keep: 3 }, at)
    expect(p?.previous).toEqual([R(19), R(18), R(17)])
  })
  it('keeps ten by default', () => {
    let p: Pointer | null = null
    for (let n = 1; n <= 30; n++) p = movePointer(p, R(n), {}, at)
    expect(p?.previous).toHaveLength(10)
  })
})

describe('canary choice', () => {
  const pointer: Pointer = {
    revision: 'aaaaaaaaaaaaaaaa',
    previous: [],
    canary: { revision: 'bbbbbbbbbbbbbbbb', percent: 10 },
  }
  it('is the same for one session every time', () => {
    const first = pickRevision('acme', pointer, 'session-1')
    for (let i = 0; i < 20; i++) expect(pickRevision('acme', pointer, 'session-1')).toBe(first)
  })
  it('sends about the chosen share of sessions to the canary', () => {
    let canary = 0
    for (let i = 0; i < 5000; i++)
      if (pickRevision('acme', pointer, `s-${i}`) === pointer.canary!.revision) canary++
    expect(canary / 5000).toBeGreaterThan(0.08)
    expect(canary / 5000).toBeLessThan(0.12)
  })
  it('sends nobody to a canary that is not set', () => {
    expect(pickRevision('acme', { ...pointer, canary: undefined }, 's-1')).toBe(pointer.revision)
  })
  it('does not send the same sessions to the canary for different tenants', () => {
    const a = Array.from({ length: 200 }, (_, i) => pickRevision('acme', pointer, `s-${i}`))
    const b = Array.from({ length: 200 }, (_, i) => pickRevision('other', pointer, `s-${i}`))
    expect(a).not.toEqual(b)
  })
})
