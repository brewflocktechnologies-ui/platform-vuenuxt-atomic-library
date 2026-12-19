#!/usr/bin/env node
/**
 * Known vulnerabilities in the production dependencies (`pnpm audit --prod`), judged by who ships them.
 *
 * - A high or critical advisory reachable from a **published package** fails the check.
 * - One reachable only from a private app (the fixture, the playground, Storybook) is reported but does not fail:
 *   it is not shipped to anyone. It is still listed in the job summary so it is seen.
 * - An advisory with a reason in docs/audit-exceptions.json is accepted until its `until` date.
 */
import { spawnSync } from 'node:child_process'
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const FAIL_AT = new Set(['high', 'critical'])

/** Turns pnpm's audit report into rows of { id, module, severity, roots, shipped, accepted }. */
export function classify(report, publishedRoots, exceptions = [], today = new Date()) {
  const rows = []
  for (const adv of Object.values(report.advisories ?? {})) {
    const roots = new Set()
    for (const f of adv.findings ?? []) for (const p of f.paths ?? []) roots.add(p.split('>')[0])
    const exception = exceptions.find(
      (e) => e.advisory === String(adv.github_advisory_id ?? adv.id) && new Date(e.until) >= today,
    )
    rows.push({
      id: adv.github_advisory_id ?? String(adv.id),
      module: adv.module_name,
      severity: adv.severity,
      title: adv.title,
      roots: [...roots].sort(),
      shipped: [...roots].some((r) => publishedRoots.has(r)),
      accepted: Boolean(exception),
    })
  }
  const failures = rows.filter((r) => FAIL_AT.has(r.severity) && r.shipped && !r.accepted)
  return { rows, failures }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // pnpm names a workspace project in an audit path as its folder with "/" turned into "__".
  const listing = spawnSync('pnpm', ['-r', 'list', '--depth', '-1', '--json'], {
    cwd: root,
    encoding: 'utf8',
    shell: process.platform === 'win32',
    maxBuffer: 64 * 1024 * 1024,
  })
  const published = new Set(
    JSON.parse(listing.stdout)
      .filter((p) => p.private === false)
      .map((p) => p.path.replace(/\\/g, '/').split('/').slice(-2).join('__')),
  )
  const audit = spawnSync('pnpm', ['audit', '--prod', '--json'], {
    cwd: root,
    encoding: 'utf8',
    shell: process.platform === 'win32',
    maxBuffer: 64 * 1024 * 1024,
  })
  let report
  try {
    report = JSON.parse(audit.stdout)
  } catch {
    console.error(
      `pnpm audit gave no report (is the registry reachable?):\n${audit.stderr || audit.stdout}`,
    )
    process.exit(2)
  }
  const file = join(root, 'docs/audit-exceptions.json')
  const exceptions = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).exceptions : []
  const { rows, failures } = classify(report, published, exceptions)
  const table = [
    '### Known vulnerabilities (production dependencies)',
    '',
    `Published packages: ${[...published].join(', ')}.`,
    '',
    rows.length ? '| Advisory | Package | Severity | Reached from | Ships |' : 'None found.',
    ...(rows.length
      ? [
          '| --- | --- | --- | --- | --- |',
          ...rows.map(
            (r) =>
              `| ${r.id} | ${r.module} | ${r.severity} | ${r.roots.join(', ')} | ${r.shipped ? (r.accepted ? 'yes (accepted)' : 'yes') : 'no'} |`,
          ),
        ]
      : []),
    '',
  ].join('\n')
  console.log(table)
  if (process.argv.includes('--summary') && process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${table}\n`)
  if (failures.length) {
    console.error(
      `Audit failed: ${failures.length} high or critical advisories reach a published package:\n${failures.map((r) => `  ${r.id} ${r.module} (${r.severity}) from ${r.roots.join(', ')}`).join('\n')}`,
    )
    process.exit(1)
  }
  console.log('Audit passed: no high or critical advisory reaches a published package.')
}
