#!/usr/bin/env node
/**
 * Adoption report for an app: how much of its UI is built from kit components, and how many guardrail problems it has.
 *
 *   ds-report [dir] [--json] [--min-share 95] [--max-exceptions 10]
 *
 * Exits 1 when the kit share is below --min-share, when any guardrail rule is violated, or when there are too many
 * `ds-exception` comments. Targets (by the tenant test): 95% or more, 0 violations, 10 or fewer exceptions.
 */
import { report } from '../src/report.js'

const args = process.argv.slice(2)
const flag = (name, fallback) =>
  args.includes(name) ? Number(args[args.indexOf(name) + 1]) : fallback
const dir = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--')) ?? 'src'
const minShare = flag('--min-share', 95)
const maxExceptions = flag('--max-exceptions', 10)

const r = report(dir)
const problems = Object.values(r.violations).reduce((a, b) => a + b, 0)
const failures = []
if (r.ui.share < minShare) failures.push(`Kit share is ${r.ui.share}%, below ${minShare}%`)
if (problems > 0) failures.push(`${problems} guardrail violation(s)`)
if (r.exceptions.length > maxExceptions)
  failures.push(`${r.exceptions.length} ds-exception comments, more than ${maxExceptions}`)

if (args.includes('--json')) {
  console.log(JSON.stringify({ ...r, failures }, null, 2))
} else {
  console.log(
    `UI built from kit components: ${r.ui.share}% (${r.ui.kit} kit, ${r.ui.raw} raw Nuxt UI, ${r.ui.native} native elements) in ${r.files} files`,
  )
  console.log(
    `Guardrail violations: ${problems}${problems ? ' ' + JSON.stringify(r.violations) : ''}`,
  )
  console.log(`Hard-coded colours or palette classes: ${r.hardCodedColours}`)
  console.log(`ds-exception comments: ${r.exceptions.length}`)
  for (const f of failures) console.error(`FAIL: ${f}`)
}
process.exit(failures.length ? 1 : 0)
