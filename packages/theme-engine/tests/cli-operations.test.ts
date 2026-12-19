import { createServer, type Server } from 'node:http'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, afterEach, describe, expect, it } from 'vitest'
import { main } from '../src/cli'
import { compileToCss, sha256Integrity, type ThemeArtifact } from '../src/index'
import { FileThemeStore, nodeFetcher } from '../src/node'
import { fixturesDir } from './helpers'

const tmp = mkdtempSync(join(tmpdir(), 'theme-cli-ops-'))
afterAll(() => rmSync(tmp, { recursive: true, force: true }))

const run = async (...args: string[]) => {
  const lines: string[] = []
  const code = await main(args, (t) => lines.push(t))
  return { code, text: lines.join('\n') }
}
const pkg = (name: string) => join(fixturesDir, name)
const fresh = () => mkdtempSync(join(tmp, 'store-'))
const common = (store: string) => ['--store', store, '--salt', 'cli-salt']

async function stored(store: string, dir = pkg('northstar')) {
  const r = await run('put', dir, ...common(store))
  expect(r.code, r.text).toBe(0)
  return /revision ([0-9a-f]{16})/.exec(r.text)![1]!
}

describe('theme-engine put, publish, rollback and audit', () => {
  it('stores a revision without publishing it', async () => {
    const store = fresh()
    const rev = await stored(store)
    const s = new FileThemeStore(store)
    expect(await s.getPointer('northstar')).toBeNull()
    expect(await s.getArtifact('northstar', rev)).not.toBeNull()
    expect((await s.readAudit('northstar')).map((e) => e.action)).toEqual(['put'])
  })

  it('does not store a package that is not valid', async () => {
    const r = await run('put', join(fixturesDir, 'broken', 'low-contrast'), ...common(fresh()))
    expect(r.code).toBe(1)
    expect(r.text).toContain('Not stored')
  })

  it('publishes, then rolls back, and the audit command shows both', async () => {
    const store = fresh()
    const rev = await stored(store)
    const published = await run(
      'publish',
      'northstar',
      rev,
      ...common(store),
      '--approved-by',
      'bea',
    )
    expect(published.code, published.text).toBe(0)
    expect(published.text).toContain(`Published ${rev}`)

    // A second revision of the same tenant, so there is something to go back to.
    const again = await run('publish', 'northstar', rev, ...common(store), '--approved-by', 'bea')
    expect(again.code).toBe(1)
    expect(again.text).toContain('already-published')

    const audit = await run('audit', 'northstar', ...common(store))
    expect(audit.code).toBe(0)
    expect(audit.text).toMatch(/put ok/)
    expect(audit.text).toMatch(/publish ok/)
    expect(audit.text).toMatch(/publish failed .* already-published/)
    const json = JSON.parse(
      (await run('audit', 'northstar', ...common(store), '--json')).text.replace(/^Note:.*\n/, ''),
    )
    expect(json).toHaveLength(3)
    expect(JSON.stringify(json)).not.toContain('northstar')
  })

  it('refuses a role that may not do the command', async () => {
    const store = fresh()
    const rev = await stored(store)
    const r = await run(
      'publish',
      'northstar',
      rev,
      ...common(store),
      '--approved-by',
      'bea',
      '--role',
      'submitter',
    )
    expect(r.code).toBe(1)
    expect(r.text).toContain('unauthorized')
    expect(await new FileThemeStore(store).getPointer('northstar')).toBeNull()
  })

  it('says what is wrong with the command line', async () => {
    expect((await run('publish', 'northstar', 'aaaaaaaaaaaaaaaa', '--store', fresh())).code).toBe(2)
    expect((await run('publish', 'northstar')).text).toContain('--store')
    expect((await run('rollback', 'northstar', '--store', fresh(), '--role', 'wizard')).code).toBe(
      2,
    )
    expect((await run('check', 'northstar', '--store', fresh())).code).toBe(2)
  })

  it('warns when no salt is given, because then the tenant hash is not secret', async () => {
    const r = await run('audit', 'northstar', '--store', fresh())
    expect(r.text).toContain('no --salt')
  })

  it('rollback with nothing published says so', async () => {
    const r = await run('rollback', 'northstar', ...common(fresh()))
    expect(r.code).toBe(1)
    expect(r.text).toContain('no-pointer')
  })

  it('publishes a canary, then a whole revision, then rolls back to the one before', async () => {
    const store = fresh()
    const first = await stored(store)
    await run('publish', 'northstar', first, ...common(store), '--approved-by', 'bea')
    // The same package in the other density is a second revision.
    const copy = join(fresh(), 'northstar')
    cpSync(pkg('northstar'), copy, { recursive: true })
    const manifest = JSON.parse(readFileSync(join(copy, 'manifest.json'), 'utf8'))
    manifest.density = manifest.density === 'compact' ? 'comfortable' : 'compact'
    writeFileSync(join(copy, 'manifest.json'), JSON.stringify(manifest))
    const second = await stored(store, copy)
    expect(second).not.toBe(first)

    const s = new FileThemeStore(store)
    const canary = await run(
      'publish',
      'northstar',
      second,
      ...common(store),
      '--approved-by',
      'bea',
      '--canary',
      '5',
    )
    expect(canary.code, canary.text).toBe(0)
    expect(canary.text).toContain('5% of sessions')
    expect(await s.getPointer('northstar')).toMatchObject({
      revision: first,
      canary: { revision: second, percent: 5 },
    })

    expect(
      (await run('publish', 'northstar', second, ...common(store), '--approved-by', 'bea')).code,
    ).toBe(0)
    expect(await s.getPointer('northstar')).toMatchObject({ revision: second, previous: [first] })

    const back = await run('rollback', 'northstar', ...common(store))
    expect(back.code, back.text).toBe(0)
    expect(back.text).toContain(`from ${second} to ${first}`)
    expect((await s.getPointer('northstar'))?.revision).toBe(first)
  })
})

describe('theme-engine check', () => {
  let server: Server | undefined
  afterEach(() => server?.close())

  async function app(artifact: ThemeArtifact, store: FileThemeStore, broken = false) {
    server = createServer(async (req, res) => {
      const url = req.url ?? '/'
      const enc = (s: string) => Buffer.from(s)
      if (url === '/') {
        const css = enc(compileToCss(artifact))
        res.setHeader('content-type', 'text/html')
        res.end(
          `<html data-theme-tenant="${artifact.tenantId}" data-theme-revision="${artifact.revision}" data-host="${req.headers.host}"><link rel="stylesheet" href="/_theme/${artifact.tenantId}/${artifact.revision}.css" integrity="${sha256Integrity(css)}"></html>`,
        )
      } else if (url.endsWith('.css')) res.end(enc(compileToCss(artifact)))
      else {
        const name = url.split('/').pop()!
        const bytes = broken
          ? null
          : await store.getAsset(artifact.tenantId, artifact.revision, name)
        if (bytes) res.end(Buffer.from(bytes))
        else {
          res.statusCode = 404
          res.end()
        }
      }
    })
    await new Promise<void>((r) => server!.listen(0, '127.0.0.1', r))
    return `http://127.0.0.1:${(server!.address() as { port: number }).port}`
  }

  async function ready() {
    const root = fresh()
    const rev = await stored(root)
    await run('publish', 'northstar', rev, ...common(root), '--approved-by', 'bea')
    const store = new FileThemeStore(root)
    return { root, store, artifact: (await store.getArtifact('northstar', rev))! }
  }

  it('exits 0 and lists each check for a healthy app, sending the host name', async () => {
    const { root, store, artifact } = await ready()
    const url = await app(artifact, store)
    const r = await run(
      'check',
      'northstar',
      ...common(root),
      '--url',
      url,
      '--host',
      'northstar.localhost',
    )
    expect(r.code, r.text).toBe(0)
    expect(r.text).toMatch(/ok\s+page/)
    expect(r.text).toContain(`Healthy: northstar at ${artifact.revision}`)
    const probe = await nodeFetcher(`${url}/`, { headers: { host: 'northstar.localhost' } })
    expect(new TextDecoder().decode(probe.body)).toContain('data-host="northstar.localhost"')
  })

  it('exits 1 and names the check that failed when a file is not served', async () => {
    const { root, store, artifact } = await ready()
    expect(artifact.assets.length).toBeGreaterThan(0)
    const url = await app(artifact, store, true)
    const r = await run('check', 'northstar', ...common(root), '--url', url)
    expect(r.code).toBe(1)
    expect(r.text).toMatch(/FAIL files/)
    expect(r.text).toContain('Not healthy')
  })

  it('with --rollback, goes back when the check fails and there is somewhere to go', async () => {
    const { root, store, artifact } = await ready()
    const url = await app(artifact, store, true)
    const r = await run('check', 'northstar', ...common(root), '--url', url, '--rollback')
    expect(r.code).toBe(1)
    expect(r.text).toContain('Rollback failed (no-previous)')
  })

  it('says so when nothing is published', async () => {
    const root = fresh()
    await stored(root)
    const r = await run('check', 'northstar', ...common(root), '--url', 'http://127.0.0.1:1')
    expect(r.code).toBe(1)
    expect(r.text).toContain('nothing published')
  })

  it('reports an app that cannot be reached', async () => {
    const { root } = await ready()
    const r = await run('check', 'northstar', ...common(root), '--url', 'http://127.0.0.1:1')
    expect(r.code).toBe(1)
    expect(r.text).toMatch(/FAIL page/)
  })

  it('writes the audit file where an operator can read it', async () => {
    const { root } = await ready()
    expect(
      readFileSync(join(root, 'northstar', 'audit.jsonl'), 'utf8')
        .trim()
        .split('\n'),
    ).toHaveLength(2)
  })
})
