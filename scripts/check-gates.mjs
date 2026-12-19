#!/usr/bin/env node
/**
 * Quality-gate traceability: every gate in docs/quality-gates.json maps to a job in .github/workflows/pr.yml
 * that runs the named command, and docs/quality-gates.md lists every gate. A gate that exists only on paper fails.
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const gates = JSON.parse(readFileSync(join(root, 'docs/quality-gates.json'), 'utf8'))
const workflow = readFileSync(join(root, '.github/workflows/pr.yml'), 'utf8').replace(/\r\n/g, '\n')

/** Splits the `jobs:` section into { name: text }. Two-space-indented keys are jobs. */
export function jobs(yaml) {
  const body = yaml.slice(yaml.indexOf('\njobs:\n') + 7)
  const out = {}
  let current = null
  for (const line of body.split('\n')) {
    const m = /^ {2}([a-z0-9-]+):\s*$/.exec(line)
    if (m) {
      if (m[1] in out) throw new Error(`Duplicate job "${m[1]}" in pr.yml`)
      current = m[1]
      out[current] = ''
    } else if (current) out[current] += `${line}\n`
  }
  return out
}

const problems = []
const found = jobs(workflow)
const doc = existsSync(join(root, 'docs/quality-gates.md'))
  ? readFileSync(join(root, 'docs/quality-gates.md'), 'utf8')
  : ''
if (!doc) problems.push('docs/quality-gates.md is missing')

for (const g of gates) {
  const text = found[g.job]
  if (text === undefined) problems.push(`"${g.gate}": there is no job "${g.job}" in pr.yml`)
  else if (/^\s+if:\s*false\s*$/m.test(text))
    problems.push(`"${g.gate}": job "${g.job}" is disabled (if: false)`)
  else if (!text.includes(g.contains))
    problems.push(`"${g.gate}": job "${g.job}" does not run anything containing "${g.contains}"`)
  if (doc && !doc.includes(g.gate))
    problems.push(`"${g.gate}": not listed in docs/quality-gates.md`)
}
// Every job in the workflow is accounted for, so a new job cannot be added without a gate.
const named = new Set(gates.map((g) => g.job))
for (const job of Object.keys(found)) {
  if (!named.has(job) && !['storybook-build', 'nuxt-build'].includes(job))
    problems.push(`job "${job}" in pr.yml has no entry in docs/quality-gates.json`)
}

if (problems.length) {
  console.error(
    `Gate check failed (${problems.length}):\n${problems.map((p) => `  ${p}`).join('\n')}`,
  )
  process.exit(1)
}
console.log(`Gate check passed: ${gates.length} gates, ${Object.keys(found).length} jobs.`)
