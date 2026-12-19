import { compile } from './compile.js'
import type { ThemeArtifact } from './contract.js'
import { makeAuditEvent } from './audit.js'
import { presetPackage } from './preset.js'
import { StoreError, type ThemeStore } from './store.js'
import { verifyArtifact } from './verify.js'

export interface ConformanceCase {
  name: string
  run: () => Promise<void>
}

export interface StoreHandle {
  store: ThemeStore
  /** Called after each case, to remove what the store made. */
  cleanup?: () => Promise<void>
}

class Failure extends Error {}
const check = (condition: unknown, message: string): void => {
  if (!condition) throw new Failure(message)
}

async function rejectsWith(
  code: string,
  work: () => Promise<unknown>,
  what: string,
): Promise<void> {
  try {
    await work()
  } catch (e) {
    check(
      e instanceof StoreError && e.code === code,
      `${what}: expected a StoreError "${code}", got ${String(e)}`,
    )
    return
  }
  throw new Failure(`${what}: expected a StoreError "${code}", but nothing was thrown`)
}

const sample = (palette: string, tenantId: string): ThemeArtifact => {
  const r = compile(presetPackage(palette, tenantId))
  if (!r.ok)
    throw new Error(`The sample theme did not compile: ${r.errors.map((e) => e.code).join(', ')}`)
  return r.artifact
}

const audit = (revision: string, n = 0) =>
  makeAuditEvent({
    tenantId: 'conformance',
    salt: 'conformance-salt',
    revision,
    action: 'publish',
    actor: { id: `actor-${n}`, role: 'publisher' },
    result: 'ok',
    now: new Date(Date.UTC(2026, 0, 1, 0, 0, n)),
  })

const TENANT = 'conformance'

/**
 * The tests every theme store must pass: the reference store here, and the platform's own store in its own CI.
 * The suite does not depend on a test runner. Run each case in a runner of your choice:
 *
 *   for (const c of storeConformance(async () => ({ store: new MyStore() })))
 *     it(c.name, c.run)
 */
export function storeConformance(factory: () => Promise<StoreHandle>): ConformanceCase[] {
  const cases: ConformanceCase[] = []
  const add = (name: string, body: (store: ThemeStore) => Promise<void>) =>
    cases.push({
      name,
      run: async () => {
        const handle = await factory()
        try {
          await body(handle.store)
        } finally {
          await handle.cleanup?.()
        }
      },
    })

  const a = sample('indigo', TENANT)
  const b = sample('emerald', TENANT)
  const c = sample('violet', TENANT)

  add('an artefact that was put can be read back, and an unknown one is null', async (s) => {
    check((await s.getArtifact(TENANT, a.revision)) === null, 'an unknown revision must be null')
    check((await s.getPointer(TENANT)) === null, 'a tenant with no pointer must give null')
    await s.putArtifact(TENANT, a, [])
    const back = await s.getArtifact(TENANT, a.revision)
    check(
      JSON.stringify(back) === JSON.stringify(a),
      'the artefact read back must equal the one put',
    )
    check(
      verifyArtifact(back, { tenantId: TENANT, revision: a.revision }).ok,
      'the artefact read back must verify',
    )
  })

  add('putting the same bytes again does nothing', async (s) => {
    await s.putArtifact(TENANT, a, [])
    await s.putArtifact(TENANT, a, [])
  })

  add('a revision cannot be replaced with other content', async (s) => {
    await s.putArtifact(TENANT, a, [])
    const changed = { ...a, report: { ...a.report, warnings: [{ code: 'x', message: 'changed' }] } }
    await rejectsWith('immutable', () => s.putArtifact(TENANT, changed, []), 'replacing a revision')
    const back = await s.getArtifact(TENANT, a.revision)
    check(JSON.stringify(back) === JSON.stringify(a), 'the stored artefact must not change')
  })

  add('stored files round trip, and cannot be replaced', async (s) => {
    const file = { name: '0123456789abcdef.png', bytes: new Uint8Array([1, 2, 3, 4]) }
    await s.putArtifact(TENANT, a, [file])
    const back = await s.getAsset(TENANT, a.revision, file.name)
    check(
      back !== null && back.length === 4 && back[3] === 4,
      'the file read back must equal the one put',
    )
    check(
      (await s.getAsset(TENANT, a.revision, 'fedcba9876543210.png')) === null,
      'an unknown file must be null',
    )
    await rejectsWith(
      'immutable',
      () => s.putArtifact(TENANT, a, [{ ...file, bytes: new Uint8Array([9]) }]),
      'replacing a stored file',
    )
  })

  add('names that could escape a folder are refused', async (s) => {
    await rejectsWith(
      'invalid-name',
      () => s.getArtifact('../x', a.revision),
      'a tenant id with dots',
    )
    await rejectsWith(
      'invalid-name',
      () => s.getArtifact(TENANT, '../../etc'),
      'a revision with dots',
    )
    await rejectsWith(
      'invalid-name',
      () => s.getAsset(TENANT, a.revision, '../a.png'),
      'a file name with dots',
    )
    await rejectsWith(
      'invalid-name',
      () => s.putArtifact('Bad Tenant', a, []),
      'a tenant id with a space',
    )
  })

  add('the pointer changes only when the expected revision is current', async (s) => {
    await s.putArtifact(TENANT, a, [])
    await s.putArtifact(TENANT, b, [])
    await rejectsWith(
      'conflict',
      () => s.setPointer(TENANT, a.revision, a.revision),
      'a first pointer with a wrong expectation',
    )
    const first = await s.setPointer(TENANT, a.revision, null)
    check(
      first.revision === a.revision && first.previous.length === 0,
      'the first pointer has no history',
    )
    await rejectsWith(
      'conflict',
      () => s.setPointer(TENANT, b.revision, null),
      'a stale expectation',
    )
    await rejectsWith(
      'conflict',
      () => s.setPointer(TENANT, b.revision, b.revision),
      'a wrong expectation',
    )
    const second = await s.setPointer(TENANT, b.revision, a.revision)
    check(second.revision === b.revision, 'the pointer must move')
    check(
      JSON.stringify(await s.getPointer(TENANT)) === JSON.stringify(second),
      'getPointer must return what setPointer returned',
    )
  })

  add('a pointer cannot point at a revision that is not stored', async (s) => {
    await s.putArtifact(TENANT, a, [])
    await rejectsWith(
      'missing-revision',
      () => s.setPointer(TENANT, b.revision, null),
      'a missing revision',
    )
    check((await s.getPointer(TENANT)) === null, 'a failed move must leave no pointer')
  })

  add('the pointer keeps the newest earlier revisions, newest first', async (s) => {
    for (const x of [a, b, c]) await s.putArtifact(TENANT, x, [])
    await s.setPointer(TENANT, a.revision, null)
    await s.setPointer(TENANT, b.revision, a.revision)
    const p = await s.setPointer(TENANT, c.revision, b.revision)
    check(
      JSON.stringify(p.previous) === JSON.stringify([b.revision, a.revision]),
      'previous must be newest first',
    )
    const capped = await s.setPointer(TENANT, a.revision, c.revision, { keep: 1 })
    check(
      JSON.stringify(capped.previous) === JSON.stringify([c.revision]),
      'keep must limit the history, and a revision is not its own previous',
    )
  })

  add('a rollback can leave the replaced revision out of the history', async (s) => {
    for (const x of [a, b]) await s.putArtifact(TENANT, x, [])
    await s.setPointer(TENANT, a.revision, null)
    await s.setPointer(TENANT, b.revision, a.revision)
    const p = await s.setPointer(TENANT, a.revision, b.revision, { discardCurrent: true })
    check(
      p.revision === a.revision && p.previous.length === 0,
      'the replaced revision must not be a rollback target',
    )
  })

  add('of many writers with the same expectation, exactly one wins', async (s) => {
    for (const x of [a, b, c]) await s.putArtifact(TENANT, x, [])
    await s.setPointer(TENANT, a.revision, null)
    const targets = [
      b.revision,
      c.revision,
      b.revision,
      c.revision,
      b.revision,
      c.revision,
      b.revision,
      c.revision,
    ]
    const results = await Promise.allSettled(
      targets.map((t) => s.setPointer(TENANT, t, a.revision)),
    )
    const won = results.filter((r) => r.status === 'fulfilled')
    check(won.length === 1, `exactly one writer must win, ${won.length} did`)
    for (const r of results)
      if (r.status === 'rejected')
        check(
          r.reason instanceof StoreError && r.reason.code === 'conflict',
          'a loser must get a conflict',
        )
    const p = await s.getPointer(TENANT)
    check(p !== null && targets.includes(p.revision), 'the pointer must be the winner')
  })

  add('a canary is set, cleared and ended by the next move', async (s) => {
    for (const x of [a, b, c]) await s.putArtifact(TENANT, x, [])
    await s.setPointer(TENANT, a.revision, null)
    await rejectsWith(
      'invalid-canary',
      () => s.setCanary(TENANT, { revision: a.revision, percent: 5 }, a.revision),
      'a canary equal to the current revision',
    )
    await rejectsWith(
      'invalid-canary',
      () => s.setCanary(TENANT, { revision: b.revision, percent: 0 }, a.revision),
      'a share of 0',
    )
    await rejectsWith(
      'invalid-canary',
      () => s.setCanary(TENANT, { revision: b.revision, percent: 90 }, a.revision),
      'a share over the limit',
    )
    await rejectsWith(
      'conflict',
      () => s.setCanary(TENANT, { revision: b.revision, percent: 5 }, b.revision),
      'a stale expectation',
    )
    await rejectsWith(
      'missing-revision',
      () => s.setCanary(TENANT, { revision: 'ffffffffffffffff', percent: 5 }, a.revision),
      'a canary that is not stored',
    )
    const withCanary = await s.setCanary(TENANT, { revision: b.revision, percent: 5 }, a.revision)
    check(
      withCanary.canary?.revision === b.revision && withCanary.canary.percent === 5,
      'the canary must be on the pointer',
    )
    check(withCanary.revision === a.revision, 'a canary does not move the pointer')
    const cleared = await s.setCanary(TENANT, null, a.revision)
    check(cleared.canary === undefined, 'the canary must clear')
    await s.setCanary(TENANT, { revision: b.revision, percent: 5 }, a.revision)
    const moved = await s.setPointer(TENANT, c.revision, a.revision)
    check(moved.canary === undefined, 'moving the pointer must end the canary')
  })

  add(
    'the audit log only grows, in order, and keeps every line of concurrent appends',
    async (s) => {
      check((await s.readAudit(TENANT)).length === 0, 'a new log is empty')
      for (let i = 0; i < 3; i++) await s.appendAudit(TENANT, audit(a.revision, i))
      const three = await s.readAudit(TENANT)
      check(
        three.length === 3 && three.map((e) => e.actor.id).join() === 'actor-0,actor-1,actor-2',
        'lines must keep their order',
      )
      await Promise.all(
        Array.from({ length: 20 }, (_, i) => s.appendAudit(TENANT, audit(b.revision, 10 + i))),
      )
      const all = await s.readAudit(TENANT)
      check(all.length === 23, `all concurrent appends must be kept, got ${all.length}`)
      check(
        JSON.stringify(all.slice(0, 3)) === JSON.stringify(three),
        'earlier lines must not change',
      )
    },
  )

  add('a read during a write gives nothing or the whole artefact, never a part', async (s) => {
    const big = { name: 'aaaaaaaaaaaaaaaa.woff2', bytes: new Uint8Array(512 * 1024).fill(7) }
    const reads = Array.from({ length: 40 }, () => s.getArtifact(TENANT, a.revision))
    const write = s.putArtifact(TENANT, a, [big])
    const seen = await Promise.all(reads)
    await write
    for (const r of seen)
      check(
        r === null || verifyArtifact(r, { tenantId: TENANT, revision: a.revision }).ok,
        'a read must not see a partial artefact',
      )
    const asset = await s.getAsset(TENANT, a.revision, big.name)
    check(
      asset !== null && asset.length === big.bytes.length,
      'once the artefact is readable its files are there',
    )
  })

  return cases
}
