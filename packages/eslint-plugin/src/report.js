import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { Linter } from 'eslint'
import { parse } from 'vue-eslint-parser'
import tsParser from '@typescript-eslint/parser'
import plugin from './index.js'

/** Native elements that carry a look of their own, and so should be a kit component. */
const NATIVE_UI = new Set([
  'button',
  'input',
  'select',
  'textarea',
  'a',
  'dialog',
  'details',
  'summary',
  'table',
  'form',
  'label',
  'progress',
])
const SKIP = new Set(['node_modules', 'dist', 'coverage', '.git'])

function* files(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue
    const full = join(dir, name)
    if (statSync(full).isDirectory()) yield* files(full)
    else if (
      /\.(vue|ts|js)$/.test(name) &&
      !/\.(test|spec|stories)\./.test(name) &&
      !name.endsWith('.d.ts')
    )
      yield full
  }
}

function elements(node, out = []) {
  if (!node || typeof node !== 'object') return out
  if (node.type === 'VElement') out.push(node.rawName)
  for (const key of ['children', 'body'])
    if (Array.isArray(node[key])) node[key].forEach((c) => elements(c, out))
  return out
}

/** Counts how much of an app's UI is built from kit components, and the guardrail problems in it. */
export function report(dir) {
  const linter = new Linter({ configType: 'flat' })
  const config = plugin.configs.app.map((c) => ({
    ...c,
    files: ['**/*.{vue,ts,js}'],
    linterOptions: { reportUnusedDisableDirectives: 'off' },
  }))
  const ui = { kit: 0, raw: 0, native: 0 }
  const violations = {}
  const exceptions = []
  let count = 0

  for (const file of files(dir)) {
    count++
    const code = readFileSync(file, 'utf8')
    const rel = relative(dir, file).split('\\').join('/')

    if (file.endsWith('.vue')) {
      const ast = parse(code, { sourceType: 'module', parser: tsParser })
      for (const tag of elements(ast.templateBody)) {
        if (/^P[A-Z]/.test(tag)) ui.kit++
        else if (/^U[A-Z]/.test(tag)) ui.raw++
        else if (NATIVE_UI.has(tag)) ui.native++
      }
    }

    for (const m of linter.verify(code, config, { filename: file })) {
      if (m.ruleId?.startsWith('ds/')) violations[m.ruleId] = (violations[m.ruleId] ?? 0) + 1
    }
    code.split(/\r?\n/).forEach((line, i) => {
      const m =
        /^\s*(?:\/\/|\/\*|<!--)[^'"`]*ds-exception:\s*#(\d+)\s*(.*)/.exec(line) ??
        /\s\/\/\s*eslint-disable-line[^'"`]*ds-exception:\s*#(\d+)\s*(.*)/.exec(line)
      if (m)
        exceptions.push({
          file: rel,
          line: i + 1,
          issue: Number(m[1]),
          reason: m[2].replace(/\s*(?:\*\/|--!?>)\s*$/, '').trim(),
        })
    })
  }

  const total = ui.kit + ui.raw + ui.native
  return {
    files: count,
    ui: { ...ui, total, share: total ? Math.round((ui.kit / total) * 1000) / 10 : 100 },
    violations,
    hardCodedColours:
      (violations['ds/no-hardcoded-color'] ?? 0) + (violations['ds/no-palette-classes'] ?? 0),
    exceptions,
  }
}
