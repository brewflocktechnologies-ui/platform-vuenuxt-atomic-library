#!/usr/bin/env node
/**
 * Runs the whole path of one tenant, as the people involved would, with the real commands, and times each stage:
 *
 *   validate -> report -> store -> publish -> look at the page on the Nuxt fixture -> roll back -> publish again
 *
 *   node scripts/pilot-run.mjs [<package folder>] [--tenant <id>]
 *
 * The package folder defaults to the `northstar` fixture, an internal tenant that behaves like a real one (a
 * brand colour, a font choice and a logo). Build the fixture app first: `pnpm --filter nuxt-fixture build:app`.
 * This is the dry run that comes before a pilot with a real tenant (docs/pilot-record.md).
 */
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { run, startApp } from './rollback-drill.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/** Runs the path. Returns { ok, tenant, stages: [{ stage, who, command, code, ms, ok }], revisions }. */
export async function runPilot({ dir, say = () => {} } = {}) {
  const source = resolve(dir ?? join(root, 'packages/theme-engine/fixtures/northstar'))
  const work = mkdtempSync(join(tmpdir(), 'pilot-run-'))
  const store = join(work, 'store')
  const stages = []
  let server
  try {
    const manifest = JSON.parse(readFileSync(join(source, 'manifest.json'), 'utf8'))
    const tenant = manifest.tenantId
    // Revision 1 is the package in the other density, so there is something to roll back to.
    const first = join(work, 'package-1')
    cpSync(source, first, { recursive: true })
    const m = JSON.parse(readFileSync(join(first, 'manifest.json'), 'utf8'))
    m.density = m.density === 'compact' ? 'comfortable' : 'compact'
    writeFileSync(join(first, 'manifest.json'), JSON.stringify(m))

    server = await startApp(store)
    const url = `http://127.0.0.1:${server.port}`
    const base = ['--store', store]
    const host = ['--url', url, '--host', `${tenant}.localhost`]
    const shown = (t) =>
      t
        .split(work)
        .join('<work>')
        .split(root)
        .join('<repo>')
        .replace(`127.0.0.1:${server.port}`, '<app>')
        .replace(/\\/g, '/')
    const stage = async (name, who, args, expectOk = true) => {
      const r = await run(args)
      const ok = (r.code === 0) === expectOk
      stages.push({ stage: name, who, command: shown(`theme-engine ${args.join(' ')}`), ...r, ok })
      say(`${ok ? 'ok  ' : 'FAIL'} ${name} (${r.ms} ms)`)
      return r
    }
    const revisionOf = (text) => /revision ([0-9a-f]{16})/.exec(text)?.[1]

    await stage('Validate the package', 'tenant designer', ['validate', source])
    await stage('Read the report', 'mapper', ['report', source])
    const put1 = await stage('Store revision 1', 'submitter', [
      'put',
      first,
      ...base,
      '--actor',
      'pilot-submitter',
    ])
    const put2 = await stage('Store the pilot revision', 'submitter', [
      'put',
      source,
      ...base,
      '--actor',
      'pilot-submitter',
    ])
    const r1 = revisionOf(put1.out)
    const r2 = revisionOf(put2.out)
    if (!r1 || !r2 || r1 === r2) throw new Error('The two revisions were not made')

    const publish = (rev) => [
      'publish',
      tenant,
      rev,
      ...base,
      '--approved-by',
      'pilot-approver',
      '--actor',
      'pilot-publisher',
    ]
    const check = ['check', tenant, ...base, '--actor', 'pilot-publisher', ...host]
    await stage('Publish revision 1', 'publisher', publish(r1))
    await stage('Publish the pilot revision', 'publisher', publish(r2))
    await stage('Look at the page on the fixture', 'publisher', check)
    await stage('Roll back', 'rollbacker', [
      'rollback',
      tenant,
      ...base,
      '--actor',
      'pilot-rollbacker',
    ])
    await stage('Look at the page after the rollback', 'publisher', check)
    await stage('Publish the pilot revision again', 'publisher', publish(r2))
    await stage('Look at the page again', 'publisher', check)
    const audit = await run(['audit', tenant, ...base, '--actor', 'pilot-auditor'])
    stages.push({
      stage: 'Read the audit log',
      who: 'auditor',
      command: shown(`theme-engine audit ${tenant} --store <work>/store`),
      code: audit.code,
      ms: audit.ms,
      ok: audit.code === 0,
    })

    const pointer = JSON.parse(readFileSync(join(store, tenant, 'pointer.json'), 'utf8'))
    const ok = stages.every((s) => s.ok) && pointer.revision === r2
    return { ok, tenant, stages, revisions: { first: r1, pilot: r2 }, audit: audit.out, pointer }
  } finally {
    server?.stop()
    await new Promise((r) => setTimeout(r, 200))
    rmSync(work, { recursive: true, force: true })
  }
}

export function render(result) {
  const rows = result.stages
    .map(
      (s) =>
        `| ${s.stage} | ${s.who} | \`${s.command.replace(/\\/g, '\\\\').replace(/\|/g, '\\|')}\` | ${s.code} | ${s.ms} ms |`,
    )
    .join('\n')
  const total = result.stages.reduce((n, s) => n + s.ms, 0)
  return `${rows}\n\nTotal command time: ${(total / 1000).toFixed(1)} s. Result: ${result.ok ? 'every stage did what it should' : 'FAILED'}.`
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = process.argv.slice(2).find((a) => !a.startsWith('--'))
  const result = await runPilot({ dir, say: console.log })
  console.log(`\n${render(result)}`)
  process.exitCode = result.ok ? 0 : 1
}
