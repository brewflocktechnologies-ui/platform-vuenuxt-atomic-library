#!/usr/bin/env node
/**
 * Licence allow-list for the production dependency tree (`pnpm licenses list --prod`).
 * Fails on any licence that is not in docs/allowed-licences.json and has no listed exception.
 * `--summary` also writes a table to the GitHub job summary.
 */
import { execFileSync } from 'node:child_process'
import { appendFileSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/**
 * True when the SPDX expression is allowed: `A OR B` needs one side, `A AND B` needs both, brackets group.
 * A name that is not a plain licence id (such as "Unknown" or "SEE LICENSE IN x") is simply not in the list.
 */
export function expressionAllowed(expression, allowed) {
  const tokens = expression.match(/\(|\)|[^\s()]+/g) ?? []
  let i = 0
  const orExpr = () => {
    let ok = andExpr()
    while (tokens[i] === 'OR') {
      i++
      const right = andExpr()
      ok = ok || right
    }
    return ok
  }
  const andExpr = () => {
    let ok = atom()
    while (tokens[i] === 'AND') {
      i++
      const right = atom()
      ok = ok && right
    }
    return ok
  }
  const atom = () => {
    if (tokens[i] === '(') {
      i++
      const ok = orExpr()
      if (tokens[i] === ')') i++
      return ok
    }
    // A licence id is one token; anything else up to the next operator or bracket is read as one name.
    const words = []
    while (i < tokens.length && !['OR', 'AND', ')'].includes(tokens[i])) words.push(tokens[i++])
    return allowed.includes(words.join(' '))
  }
  const result = orExpr()
  return i === tokens.length && result
}

export function check(licences, policy) {
  const exceptions = new Map(policy.exceptions.map((e) => [e.name, e]))
  const problems = []
  const rows = []
  for (const [licence, packages] of Object.entries(licences)) {
    for (const pkg of packages) {
      const ok = expressionAllowed(licence, policy.allowed)
      const exception = exceptions.get(pkg.name)
      rows.push({ name: pkg.name, versions: pkg.versions.join(', '), licence, ok, exception })
      if (!ok && !exception)
        problems.push(
          `${pkg.name}@${pkg.versions.join(', ')} uses "${licence}", which is not allowed`,
        )
    }
  }
  return { problems, rows }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const policy = JSON.parse(readFileSync(join(root, 'docs/allowed-licences.json'), 'utf8'))
  const raw = execFileSync('pnpm', ['licenses', 'list', '--prod', '--json'], {
    cwd: root,
    encoding: 'utf8',
    shell: process.platform === 'win32',
    maxBuffer: 64 * 1024 * 1024,
  })
  const { problems, rows } = check(JSON.parse(raw), policy)
  const byLicence = new Map()
  for (const r of rows) byLicence.set(r.licence, (byLicence.get(r.licence) ?? 0) + 1)
  const excepted = rows.filter((r) => !r.ok && r.exception)
  const table = [
    '### Licences (production dependencies)',
    '',
    '| Licence | Packages |',
    '| --- | --- |',
    ...[...byLicence].sort((a, b) => b[1] - a[1]).map(([l, n]) => `| ${l} | ${n} |`),
    '',
    ...(excepted.length
      ? [
          'Listed exceptions:',
          '',
          ...excepted.map(
            (r) =>
              `- ${r.name}@${r.versions} (${r.licence})${r.exception.reviewedBy ? '' : ': not yet reviewed'}`,
          ),
          '',
        ]
      : []),
  ].join('\n')
  console.log(table)
  if (process.argv.includes('--summary') && process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${table}\n`)
  if (problems.length) {
    console.error(
      `Licence check failed (${problems.length}):\n${problems.map((p) => `  ${p}`).join('\n')}`,
    )
    process.exit(1)
  }
  console.log(`Licence check passed: ${rows.length} packages.`)
}
