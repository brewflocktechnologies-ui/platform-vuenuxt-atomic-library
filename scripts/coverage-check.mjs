#!/usr/bin/env node
/**
 * Coverage thresholds only go up. Reads each package's vitest config and compares its thresholds with
 * docs/coverage-baseline.json. With `--summary` it also prints the measured coverage of every package (from
 * `coverage/coverage-summary.json`, written by `pnpm test:coverage`) as a table, and appends it to the job summary
 * on GitHub.
 */
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const baseline = JSON.parse(readFileSync(join(root, 'docs/coverage-baseline.json'), 'utf8'))
const problems = []

const configOf = (pkg) =>
  ['vitest.config.ts', 'vitest.config.js', 'vitest.config.mjs']
    .map((f) => join(root, pkg, f))
    .find((f) => existsSync(f))

/** The `thresholds: { ... }` block of a config, as text, with nested braces kept. */
function thresholdsBlock(text) {
  const start = text.indexOf('thresholds:')
  if (start < 0) return undefined
  const open = text.indexOf('{', start)
  let depth = 0
  for (let i = open; i < text.length; i++) {
    if (text[i] === '{') depth++
    else if (text[i] === '}' && --depth === 0) return text.slice(open + 1, i)
  }
  return undefined
}

const number = (block, key) => {
  const m = new RegExp(`(?:^|[,{\\s])${key}:\\s*(\\d+(?:\\.\\d+)?)`).exec(block)
  return m ? Number(m[1]) : undefined
}

for (const [pkg, floor] of Object.entries(baseline.packages)) {
  const file = configOf(pkg)
  if (!file) {
    problems.push(`${pkg}: no vitest config`)
    continue
  }
  const block = thresholdsBlock(readFileSync(file, 'utf8'))
  if (!block) {
    problems.push(`${pkg}: the vitest config has no coverage thresholds`)
    continue
  }
  // The top-level numbers are the ones before any nested folder block.
  const top = block.replace(/'[^']+':\s*\{[^}]*\}/g, '')
  for (const key of ['statements', 'branches']) {
    const set = number(top, key)
    if (set === undefined) problems.push(`${pkg}: no ${key} threshold`)
    else if (set < floor[key])
      problems.push(`${pkg}: ${key} threshold is ${set}, below the baseline ${floor[key]}`)
  }
  for (const [folder, f] of Object.entries(baseline.folders?.[pkg] ?? {})) {
    const m = new RegExp(
      `'${folder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}':\\s*\\{([^}]*)\\}`,
    ).exec(block)
    if (!m) {
      problems.push(`${pkg}: no threshold for ${folder}`)
      continue
    }
    for (const key of ['statements', 'branches']) {
      const set = number(m[1], key)
      if (set === undefined || set < f[key])
        problems.push(`${pkg}: ${folder} ${key} threshold is ${set}, below the baseline ${f[key]}`)
    }
  }
}

if (process.argv.includes('--summary')) {
  const rows = ['| Package | Statements | Branches | Threshold |', '| --- | --- | --- | --- |']
  for (const [pkg, floor] of Object.entries(baseline.packages)) {
    const file = join(root, pkg, 'coverage/coverage-summary.json')
    if (!existsSync(file)) {
      rows.push(
        `| ${pkg} | not measured | not measured | ${floor.statements} / ${floor.branches} |`,
      )
      continue
    }
    const { total } = JSON.parse(readFileSync(file, 'utf8'))
    rows.push(
      `| ${pkg} | ${total.statements.pct}% | ${total.branches.pct}% | ${floor.statements} / ${floor.branches} |`,
    )
  }
  const text = `### Code coverage\n\n${rows.join('\n')}\n`
  console.log(text)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text)
}

if (problems.length) {
  console.error(
    `Coverage check failed (${problems.length}):\n${problems.map((p) => `  ${p}`).join('\n')}`,
  )
  process.exit(1)
}
console.log(
  `Coverage check passed: ${Object.keys(baseline.packages).length} packages, thresholds at or above the baseline.`,
)
