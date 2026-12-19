#!/usr/bin/env node
/**
 * Public API report for the published packages.
 *
 *   node scripts/api-report.mjs                write api/*.api.json from the built packages
 *   node scripts/api-report.mjs --check        fail if the committed report is out of date (reviewers see API changes in the PR)
 *   node scripts/api-report.mjs --breaking <ref>
 *                                              fail if the API lost or changed an export or token compared with <ref>
 *                                              and there is no `major` changeset for that package
 *
 * Run `pnpm build` first: it reads dist/*.d.ts and the token docs.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { isAdditive } from './api-compat.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const apiDir = join(root, 'api')

const packages = [
  {
    name: '@brewflocktechnologies-ui/ui-kit',
    file: 'ui-kit.api.json',
    dir: join(root, 'packages/ui-kit'),
    entries: {
      '.': 'dist/index.d.ts',
      './vite': 'dist/vite.d.ts',
      './resolver': 'dist/resolver.d.ts',
    },
  },
  {
    name: '@brewflocktechnologies-ui/ui-tokens',
    file: 'ui-tokens.api.json',
    dir: join(root, 'packages/tokens'),
    entries: {
      '.': 'dist/index.d.ts',
      './theme': 'dist/theme/index.d.ts',
      './contrast': 'dist/contrast/index.d.ts',
      './dtcg': 'dist/dtcg/index.d.ts',
    },
    tokens: true,
  },
  {
    name: '@brewflocktechnologies-ui/theme-engine',
    file: 'theme-engine.api.json',
    dir: join(root, 'packages/theme-engine'),
    entries: {
      '.': 'dist/index.d.ts',
      './assets': 'dist/assets/index.d.ts',
      './node': 'dist/node.d.ts',
    },
  },
  {
    name: '@brewflocktechnologies-ui/nuxt-theme',
    file: 'nuxt-theme.api.json',
    dir: join(root, 'packages/nuxt-theme'),
    entries: {
      '.': 'dist/module.d.ts',
      './hooks': 'dist/hooks.d.ts',
      './runtime/composables': 'dist/runtime/composables.d.ts',
    },
  },
]

function exportsOf(dir, entries) {
  const files = Object.values(entries).map((f) => join(dir, f))
  for (const f of files)
    if (!existsSync(f)) throw new Error(`${f} does not exist. Run pnpm build first.`)
  const program = ts.createProgram(files, {
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    module: ts.ModuleKind.ESNext,
    skipLibCheck: true,
    noEmit: true,
  })
  const checker = program.getTypeChecker()
  const out = {}
  for (const [entry, f] of Object.entries(entries)) {
    const source = program.getSourceFile(join(dir, f))
    const symbol = checker.getSymbolAtLocation(source)
    const api = {}
    for (const exp of symbol ? checker.getExportsOfModule(symbol) : []) {
      const target = exp.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exp) : exp
      const isType = !(target.flags & ts.SymbolFlags.Value)
      const decl = target.valueDeclaration ?? target.declarations?.[0]
      let text
      if (isType) {
        text = `type ${checker.typeToString(checker.getDeclaredTypeOfSymbol(target), undefined, ts.TypeFormatFlags.NoTruncation)}`
      } else if (decl && ts.isVariableDeclaration(decl) && decl.type) {
        // The type as written in the declaration file, for example "typeof UButton".
        text = decl.type.getText(decl.getSourceFile())
      } else {
        text = checker.typeToString(
          checker.getTypeOfSymbolAtLocation(target, source),
          undefined,
          ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.InTypeAlias,
        )
      }
      api[exp.name] = text.split(/\s+/).join(' ')
    }
    out[entry] = Object.fromEntries(Object.entries(api).sort(([a], [b]) => a.localeCompare(b)))
  }
  return out
}

function tokenNames() {
  const docs = JSON.parse(readFileSync(join(root, 'packages/tokens/dist/docs.json'), 'utf8'))
  return docs
    .filter((t) => t.cssVar)
    .map((t) => t.cssVar)
    .sort()
}

function report(pkg) {
  const api = { package: pkg.name, exports: exportsOf(pkg.dir, pkg.entries) }
  if (pkg.tokens) api.cssVariables = tokenNames()
  return `${JSON.stringify(api, null, 2)}\n`
}

/**
 * Exports that hold generated policy data, not a signature. Their printed type spells out every value, so a
 * documented policy change (a palette the hue guard now allows) changes the type without breaking anyone's code.
 * Their values may change in a minor release; removing one is still breaking.
 */
const GENERATED_DATA = new Set([
  '@brewflocktechnologies-ui/ui-tokens ./theme primaryPaletteVerdicts',
])

const args = process.argv.slice(2)
const check = args.includes('--check')
const breakingIdx = args.indexOf('--breaking')

if (breakingIdx >= 0) {
  const ref = args[breakingIdx + 1]
  const changesets = existsSync(join(root, '.changeset'))
    ? readdirSync(join(root, '.changeset'))
        .filter((f) => f.endsWith('.md') && f !== 'README.md')
        .map((f) => readFileSync(join(root, '.changeset', f), 'utf8'))
    : []
  let failed = false
  for (const pkg of packages) {
    let before
    try {
      before = JSON.parse(
        execFileSync('git', ['show', `${ref}:api/${pkg.file}`], {
          cwd: root,
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'ignore'],
        }),
      )
    } catch {
      console.log(`${pkg.name}: no report on ${ref}, nothing to compare.`)
      continue
    }
    const after = JSON.parse(report(pkg))
    const problems = []
    for (const [entry, names] of Object.entries(before.exports)) {
      for (const [name, sig] of Object.entries(names)) {
        const now = after.exports[entry]?.[name]
        if (now === undefined) problems.push(`removed export ${entry} ${name}`)
        else if (!isAdditive(sig, now) && !GENERATED_DATA.has(`${pkg.name} ${entry} ${name}`))
          problems.push(`changed export ${entry} ${name}`)
      }
    }
    for (const v of before.cssVariables ?? [])
      if (!(after.cssVariables ?? []).includes(v)) problems.push(`removed token ${v}`)
    const hasMajor = changesets.some((c) => new RegExp(`['"]${pkg.name}['"]\\s*:\\s*major`).test(c))
    if (problems.length && !hasMajor) {
      failed = true
      console.error(
        `${pkg.name}: breaking API change without a major changeset:\n  ${problems.join('\n  ')}`,
      )
    } else if (problems.length)
      console.log(
        `${pkg.name}: ${problems.length} breaking change(s), covered by a major changeset.`,
      )
    else console.log(`${pkg.name}: no breaking changes against ${ref}.`)
  }
  process.exit(failed ? 1 : 0)
}

mkdirSync(apiDir, { recursive: true })
let stale = false
for (const pkg of packages) {
  const next = report(pkg)
  const file = join(apiDir, pkg.file)
  if (check) {
    if (!existsSync(file) || readFileSync(file, 'utf8') !== next) {
      stale = true
      console.error(
        `api/${pkg.file} is out of date. Run: pnpm api:report, and commit the change so it is reviewed.`,
      )
    }
  } else {
    writeFileSync(file, next)
    console.log(`Wrote api/${pkg.file}`)
  }
}
if (check) {
  if (stale) process.exit(1)
  console.log('The API reports are up to date.')
}
