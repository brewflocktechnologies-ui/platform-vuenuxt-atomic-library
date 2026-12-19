#!/usr/bin/env node
/**
 * Reads osv-scanner's JSON report for pnpm-lock.yaml and fails on a high or critical vulnerability (score 7.0 or
 * more) that has a fixed version. Lower scores, and ones with no fix yet, are listed and not blocked.
 *
 *   osv-scanner scan source --lockfile=pnpm-lock.yaml --format json > osv.json
 *   node scripts/osv-check.mjs osv.json [--summary]
 *
 * A package may be accepted in docs/osv-exceptions.json until a date, with a reason. `pnpm audit:check` is the
 * check that says whether a published package ships the dependency, so an exception is only for what it says is
 * not shipped.
 */
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
export const BLOCK_AT = 7.0

export function evaluate(report, exceptions = [], today = new Date()) {
  const rows = []
  for (const result of report.results ?? []) {
    for (const pkg of result.packages ?? []) {
      const byId = new Map((pkg.vulnerabilities ?? []).map((v) => [v.id, v]))
      for (const group of pkg.groups ?? []) {
        const score = Number.parseFloat(group.max_severity)
        const vuln = group.ids.map((id) => byId.get(id)).find(Boolean)
        const fixed = (vuln?.affected ?? [])
          .flatMap((a) => a.ranges ?? [])
          .flatMap((r) => r.events ?? [])
          .some((e) => e.fixed)
        const exception = exceptions.find(
          (e) => e.package === pkg.package.name && new Date(e.until) >= today,
        )
        rows.push({
          id: group.ids[0],
          package: pkg.package.name,
          version: pkg.package.version,
          score: Number.isFinite(score) ? score : 0,
          fixed,
          accepted: Boolean(exception),
        })
      }
    }
  }
  const failures = rows.filter((r) => r.score >= BLOCK_AT && r.fixed && !r.accepted)
  return { rows, failures }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const input = process.argv[2]
  if (!input || input.startsWith('--')) {
    console.error('Usage: node scripts/osv-check.mjs <osv.json> [--summary]')
    process.exit(2)
  }
  const file = join(root, 'docs/osv-exceptions.json')
  const exceptions = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).exceptions : []
  const { rows, failures } = evaluate(JSON.parse(readFileSync(input, 'utf8')), exceptions)
  const table = [
    '### OSV scan of pnpm-lock.yaml',
    '',
    `${rows.length} advisories. Blocked: a score of ${BLOCK_AT} or more with a fix available.`,
    '',
    ...(rows.length
      ? [
          '| Advisory | Package | Score | Fix | Status |',
          '| --- | --- | --- | --- | --- |',
          ...rows
            .sort((a, b) => b.score - a.score)
            .map(
              (r) =>
                `| ${r.id} | ${r.package}@${r.version} | ${r.score} | ${r.fixed ? 'yes' : 'no'} | ${failures.includes(r) ? 'blocked' : r.accepted ? 'accepted' : 'listed'} |`,
            ),
          '',
        ]
      : []),
  ].join('\n')
  console.log(table)
  if (process.argv.includes('--summary') && process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${table}\n`)
  if (failures.length) {
    console.error(
      `OSV check failed: ${failures.map((r) => `${r.id} ${r.package}@${r.version} (${r.score})`).join(', ')}`,
    )
    process.exit(1)
  }
  console.log('OSV check passed.')
}
