// Moves an app off the 0.2.x theme calls (docs/migration-theme-v2.md).
//
//   node scripts/codemods/theme-v2.mjs <file or folder> [--write] [--check]
//
// Without --write it only reports. What it does:
//   - `const { primary } = useTenantTheme()` becomes `const { primary } = useTheme()` (the same `primary` ref),
//     and the import follows. The new `primary` is read-only and stays null until a provider sets a theme, so
//     check what the code does with it.
//   - Every other use of applyTenantTheme, clearTenantTheme and useTenantTheme gets a `// TODO(theme-v2)` line
//     above it that says what replaces it. These cannot be rewritten by a tool: the new way needs a compiled
//     theme artefact and a place in the page for the provider.
// Running it twice changes nothing the second time. With --check it exits 1 while any of the three calls remain.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { extname, join, relative } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

export const EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.mjs', '.vue'])
const SKIP = new Set(['node_modules', 'dist', '.nuxt', '.output', 'coverage', 'storybook-static'])

const RECIPE = {
  applyTenantTheme:
    'compile the preset (compile(presetPackage(name)) from the theme engine) and give <PThemeProvider> or the Nuxt module the artefact',
  clearTenantTheme:
    'give <PThemeProvider> or the Nuxt module another artefact, or none; read the theme with useTheme()',
  useTenantTheme:
    'read the theme with useTheme(); to change it, change the artefact the provider gets',
}
const NAMES = Object.keys(RECIPE)
const MARK = 'TODO(theme-v2)'

/** `const { primary } = useTenantTheme()` and nothing else in the pattern. */
const ONLY_PRIMARY = /(\b(?:const|let|var)\s*\{\s*primary\s*\}\s*=\s*)useTenantTheme\(\s*\)/g

/** Changes the text of one file. Returns the new text and what it found. */
export function migrateSource(text, file = 'file') {
  const findings = []
  let out = text.replace(ONLY_PRIMARY, (match, head, offset) => {
    findings.push({ file, line: lineOf(text, offset), name: 'useTenantTheme', action: 'rewritten' })
    return `${head}useTheme()`
  })

  if (out !== text) out = fixImport(out)

  const lines = out.split('\n')
  const result = []
  for (const [index, line] of lines.entries()) {
    const code = line.replace(/\/\/.*$/, '')
    const isImport = /^\s*import\b/.test(line) || /^\s*(?:[A-Za-z]+,|[A-Za-z]+)\s*$/.test(code)
    const name = NAMES.find((n) => new RegExp(`\\b${n}\\b`).test(code))
    if (name && !isImport && !/^\s*\/\//.test(line)) {
      const previous = result[result.length - 1] ?? ''
      if (!previous.includes(MARK)) {
        const indent = /^\s*/.exec(line)?.[0] ?? ''
        result.push(
          `${indent}// ${MARK}: ${name}() is deprecated. Instead, ${RECIPE[name]}. See docs/migration-theme-v2.md.`,
        )
        findings.push({ file, line: index + 1, name, action: 'commented' })
      } else findings.push({ file, line: index + 1, name, action: 'already commented' })
    }
    result.push(line)
  }
  return { text: result.join('\n'), findings }
}

/** Swaps `useTenantTheme` for `useTheme` in an import from the kit, once, and keeps the list free of duplicates. */
function fixImport(text) {
  return text.replace(
    /import\s*\{([^}]*)\}\s*from\s*(['"])@brewflocktechnologies-ui\/ui-kit\2/g,
    (match, list, quote) => {
      const names = list
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
      if (!names.includes('useTenantTheme')) return match
      // Another use of useTenantTheme in the file keeps its import.
      const rest = text.replace(match, '')
      const stillUsed = /\buseTenantTheme\b/.test(rest)
      const next = names.filter((n) => stillUsed || n !== 'useTenantTheme')
      if (!next.includes('useTheme')) next.push('useTheme')
      return `import { ${next.join(', ')} } from ${quote}@brewflocktechnologies-ui/ui-kit${quote}`
    },
  )
}

const lineOf = (text, offset) => text.slice(0, offset).split('\n').length

/** Every file of a folder (or the file itself) with a script in it. */
export function filesIn(path) {
  if (!existsSync(path)) throw new Error(`Nothing at ${path}`)
  if (statSync(path).isFile()) return [path]
  return readdirSync(path, { withFileTypes: true }).flatMap((e) =>
    SKIP.has(e.name)
      ? []
      : e.isDirectory()
        ? filesIn(join(path, e.name))
        : EXTENSIONS.has(extname(e.name))
          ? [join(path, e.name)]
          : [],
  )
}

/** Runs over a path. Returns every finding, and writes the files when `write` is set. */
export function run(path, { write = false } = {}) {
  const findings = []
  for (const file of filesIn(path)) {
    const before = readFileSync(file, 'utf8')
    const { text, findings: found } = migrateSource(before, relative(process.cwd(), file) || file)
    findings.push(...found)
    if (write && text !== before) writeFileSync(file, text)
  }
  return findings
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const path = args.find((a) => !a.startsWith('--'))
  if (!path) {
    console.error('Usage: node scripts/codemods/theme-v2.mjs <file or folder> [--write] [--check]')
    process.exit(2)
  }
  const write = args.includes('--write')
  const findings = run(path, { write })
  for (const f of findings) console.log(`${f.file}:${f.line}  ${f.name}()  ${f.action}`)
  const left = findings.filter((f) => f.action !== 'rewritten')
  console.log(
    `${findings.length} use${findings.length === 1 ? '' : 's'} found${write ? '' : ' (nothing written; add --write)'}. ${left.length} need${left.length === 1 ? 's' : ''} a person: see docs/migration-theme-v2.md.`,
  )
  if (args.includes('--check') && left.length) process.exit(1)
}
