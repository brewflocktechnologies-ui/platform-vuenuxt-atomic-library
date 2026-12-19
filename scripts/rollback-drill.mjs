#!/usr/bin/env node
/**
 * The rollback drill, run against the built Nuxt fixture app (`pnpm --filter nuxt-fixture build:app` first).
 *
 *   publish revision A, publish revision B, break B's font, run the health check (it fails), roll back, run the
 *   health check again (it passes)
 *
 * Every step is the real `theme-engine` command, as an operator would type it. The script times the steps and
 * checks the whole decision-to-healthy time against the 5 minute target.
 *
 *   node scripts/rollback-drill.mjs            print the record
 *   node scripts/rollback-drill.mjs --write    also write docs/drills/rollback-<date>.md
 */
import { execFile, spawn } from 'node:child_process'
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  unlinkSync,
  writeFileSync,
  mkdirSync,
} from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const app = join(root, 'apps/nuxt-fixture')
const bin = join(root, 'packages/theme-engine/bin/theme-engine.js')
export const TARGET_MS = 5 * 60 * 1000
const TENANT = 'fontco'

const freePort = () =>
  new Promise((res, rej) => {
    const s = createServer()
    s.once('error', rej)
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address()
      s.close(() => res(port))
    })
  })

/** Runs one `theme-engine` command. Returns { code, out, ms }. */
export const run = (args) =>
  new Promise((res) => {
    const started = performance.now()
    execFile(
      process.execPath,
      [bin, ...args],
      { env: { ...process.env, THEME_EVENT_SALT: 'drill-salt' } },
      (error, stdout, stderr) =>
        res({
          code: error ? (typeof error.code === 'number' ? error.code : 1) : 0,
          out: `${stdout}${stderr}`.trim(),
          ms: Math.round(performance.now() - started),
        }),
    )
  })

/** Starts the built fixture app on a free port, with this store. Returns { port, stop }. */
export async function startApp(store) {
  const port = await freePort()
  let log = ''
  const child = spawn(process.execPath, ['.output/server/index.mjs'], {
    cwd: app,
    env: {
      ...process.env,
      PORT: String(port),
      HOST: '127.0.0.1',
      NITRO_HOST: '127.0.0.1',
      FIXTURE_DEBUG: '1',
      THEMES_DIR: store,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  child.stdout.on('data', (d) => (log += d))
  child.stderr.on('data', (d) => (log += d))
  for (let i = 0; i < 300; i++) {
    if (child.exitCode !== null) throw new Error(`The app stopped early:\n${log}`)
    try {
      if ((await fetch(`http://127.0.0.1:${port}/__debug/theme`)).status === 200)
        return { port, stop: () => child.kill() }
    } catch {
      /* not listening yet */
    }
    await new Promise((r) => setTimeout(r, 150))
  }
  child.kill()
  throw new Error(`The app did not start:\n${log}`)
}

/** Runs the drill. Returns { ok, steps, decisionToHealthyMs, audit, revisions }. */
export async function runDrill({ say = () => {} } = {}) {
  const work = mkdtempSync(join(tmpdir(), 'rollback-drill-'))
  const store = join(work, 'store')
  const steps = []
  let server
  try {
    // Two revisions of one tenant: the package as written, and the same package in the other density.
    const pkgA = join(app, 'tenants', TENANT)
    const pkgB = join(work, 'package-b')
    cpSync(pkgA, pkgB, { recursive: true })
    const manifest = JSON.parse(readFileSync(join(pkgB, 'manifest.json'), 'utf8'))
    manifest.density = manifest.density === 'compact' ? 'comfortable' : 'compact'
    writeFileSync(join(pkgB, 'manifest.json'), JSON.stringify(manifest))

    server = await startApp(store)
    const url = `http://127.0.0.1:${server.port}`
    const base = ['--store', store]
    const shown = (text) =>
      text
        .split(work)
        .join('<work>')
        .split(root)
        .join('<repo>')
        .replace(`127.0.0.1:${server.port}`, '<app>')
        .replace(/\\/g, '/')
    const step = async (label, args, expect) => {
      const r = await run(args)
      const ok = expect === undefined ? true : (r.code === 0) === expect
      steps.push({ label, command: shown(`theme-engine ${args.join(' ')}`), ...r, ok })
      say(`${ok ? 'ok  ' : 'FAIL'} ${label} (${r.ms} ms)`)
      return r
    }
    const revisionOf = (text) => /revision ([0-9a-f]{16})/.exec(text)?.[1]

    const putA = await step(
      'Store revision A',
      ['put', pkgA, ...base, '--actor', 'drill-submitter'],
      true,
    )
    const putB = await step(
      'Store revision B',
      ['put', pkgB, ...base, '--actor', 'drill-submitter'],
      true,
    )
    const a = revisionOf(putA.out)
    const b = revisionOf(putB.out)
    if (!a || !b || a === b) throw new Error('The two revisions were not made')

    await step(
      'Publish A',
      [
        'publish',
        TENANT,
        a,
        ...base,
        '--approved-by',
        'drill-approver',
        '--actor',
        'drill-publisher',
      ],
      true,
    )
    await step(
      'Check A',
      [
        'check',
        TENANT,
        ...base,
        '--actor',
        'drill-publisher',
        '--url',
        url,
        '--host',
        `${TENANT}.localhost`,
      ],
      true,
    )
    await step(
      'Publish B',
      [
        'publish',
        TENANT,
        b,
        ...base,
        '--approved-by',
        'drill-approver',
        '--actor',
        'drill-publisher',
      ],
      true,
    )
    await step(
      'Check B (healthy)',
      [
        'check',
        TENANT,
        ...base,
        '--actor',
        'drill-publisher',
        '--url',
        url,
        '--host',
        `${TENANT}.localhost`,
      ],
      true,
    )

    // The incident: B's font file stops being served.
    const artifact = JSON.parse(readFileSync(join(store, TENANT, 'revisions', `${b}.json`), 'utf8'))
    const font = artifact.assets.find((x) => x.kind === 'font')
    if (!font) throw new Error('The drill tenant has no font to break')
    unlinkSync(join(store, TENANT, 'files', b, font.path))
    say(`Broke B: ${font.path} is gone.`)

    const decided = performance.now()
    await step(
      'Check B (the font is gone): fails',
      [
        'check',
        TENANT,
        ...base,
        '--actor',
        'drill-publisher',
        '--url',
        url,
        '--host',
        `${TENANT}.localhost`,
      ],
      false,
    )
    await step('Roll back', ['rollback', TENANT, ...base, '--actor', 'drill-rollbacker'], true)
    const after = await step(
      'Check after the rollback',
      [
        'check',
        TENANT,
        ...base,
        '--actor',
        'drill-publisher',
        '--url',
        url,
        '--host',
        `${TENANT}.localhost`,
      ],
      true,
    )
    const decisionToHealthyMs = Math.round(performance.now() - decided)
    const pointer = JSON.parse(readFileSync(join(store, TENANT, 'pointer.json'), 'utf8'))
    const audit = await run(['audit', TENANT, ...base, '--actor', 'drill-auditor'])

    const ok =
      steps.every((s) => s.ok) &&
      decisionToHealthyMs <= TARGET_MS &&
      pointer.revision === a &&
      after.code === 0
    return {
      ok,
      steps,
      decisionToHealthyMs,
      audit: audit.out,
      revisions: { a, b },
      font: font.path,
      pointer,
    }
  } finally {
    server?.stop()
    await new Promise((r) => setTimeout(r, 200))
    rmSync(work, { recursive: true, force: true })
  }
}

export function render(result, date) {
  const rows = result.steps
    .map(
      (s) =>
        `| ${s.label} | \`${s.command.replace(/\\/g, '\\\\').replace(/\|/g, '\\|')}\` | ${s.code} | ${s.ms} ms |`,
    )
    .join('\n')
  const audit = result.audit
    .split('\n')
    .filter((l) => !l.startsWith('Note:'))
    .join('\n')
  return `# Rollback drill, ${date}

Run with \`node scripts/rollback-drill.mjs --write\` against the built Nuxt fixture app (\`apps/nuxt-fixture\`), with the file store. Node ${process.version}.

**Result: ${result.ok ? 'passed' : 'FAILED'}.** From the failed check to a healthy check after the rollback: **${(result.decisionToHealthyMs / 1000).toFixed(1)} seconds** (target: 5 minutes).

## What was done

Revision A is the \`${TENANT}\` package as written (\`${result.revisions.a}\`). Revision B is the same package in the other density (\`${result.revisions.b}\`). A was published, then B. B's font file (\`${result.font}\`) was then removed from the store, which is what a lost or unreadable file looks like to the app. The health check failed. The rollback moved the pointer back to A, and the health check passed.

| Step | Command | Exit | Time |
| --- | --- | --- | --- |
${rows}

## Audit log after the drill

\`\`\`
${audit}
\`\`\`

The log shows both publishes, the failed attempt where it applies, and the rollback, each with the actor's id and role.

## What this does not measure

- The fixture app reads the pointer on every request, so the rollback shows at once. A real deployment caches the pointer. The rollback is complete when the cache lifetime has passed (60 seconds by default, see \`docs/theme-operations.md\`), so add that to the time above.
- The people: noticing the problem, deciding, and running the command. The 5 minute target is for all of them.
- A real store and a real approval screen. The platform service has its own store (it must pass the conformance suite) and its own access control.

## Next drill

Run it again each quarter (see \`docs/monthly-review.md\`) and when the store or the Nuxt module changes in a way that touches the pointer.
`
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await runDrill({ say: console.log })
  const date = new Date().toISOString().slice(0, 10)
  const text = render(result, date)
  if (process.argv.includes('--write')) {
    const dir = join(root, 'docs/drills')
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, `rollback-${date}.md`), text)
    console.log(`Wrote docs/drills/rollback-${date}.md`)
  } else console.log(`\n${text}`)
  console.log(
    result.ok
      ? `Drill passed in ${(result.decisionToHealthyMs / 1000).toFixed(1)} s.`
      : 'Drill FAILED.',
  )
  process.exitCode = result.ok ? 0 : 1
}
