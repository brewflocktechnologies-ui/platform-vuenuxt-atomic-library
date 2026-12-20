#!/usr/bin/env node
/**
 * Lists every `ds-exception: #<issue> <reason>` comment and prints JSON: { count, items }.
 * Usage: node scripts/ds-exceptions.mjs [--max <n>] [dir ...]
 * With --max, exits 1 when there are more exceptions than allowed (the app target is 10 or fewer).
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const args = process.argv.slice(2)
const maxIdx = args.indexOf('--max')
const max = maxIdx >= 0 ? Number(args.splice(maxIdx, 2)[1]) : undefined
const roots = args.length ? args : ['packages', 'apps', 'src']
const SKIP = new Set(['node_modules', 'dist', 'storybook-static', '.git', 'fixtures', 'coverage'])
const EXT = /\.(vue|ts|js|mjs|css|scss)$/
const RE = /ds-exception:\s*#(\d+)\s*(.*)/
// A comment that starts the line, or an eslint-disable-line comment after code. No quotes before the marker.
const LEADING = /^\s*(?:\/\/|\/\*|\*|<!--)[^'"`]*ds-exception:/
const TRAILING = /\s\/\/\s*eslint-disable-line[^'"`]*ds-exception:/

function* walk(dir) {
  let entries
  try {
    entries = readdirSync(dir)
  } catch {
    return
  }
  for (const name of entries) {
    if (SKIP.has(name)) continue
    const full = join(dir, name)
    const st = statSync(full)
    if (st.isDirectory()) yield* walk(full)
    else if (EXT.test(name)) yield full
  }
}

const items = []
for (const root of roots) {
  for (const file of walk(root)) {
    readFileSync(file, 'utf8')
      .split(/\r?\n/)
      .forEach((line, i) => {
        // Only count real directives, not text inside strings.
        if (!LEADING.test(line) && !TRAILING.test(line)) return
        const m = RE.exec(line)
        if (m) {
          items.push({
            file: relative('.', file).replaceAll(sep, '/'),
            line: i + 1,
            issue: Number(m[1]),
            reason: m[2].replace(/\s*(?:\*\/|--!?>)\s*$/, '').trim(),
          })
        }
      })
  }
}

console.log(JSON.stringify({ count: items.length, items }, null, 2))
if (max !== undefined && items.length > max) {
  console.error(`${items.length} ds-exception comments, more than the allowed ${max}.`)
  process.exit(1)
}
