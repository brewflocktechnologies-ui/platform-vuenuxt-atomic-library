import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildOutputs } from './emit.ts'
import { computeThemeData, themeTs } from './theme.ts'
import { loadTokens, readSourceFiles } from './model.ts'
import { validate } from './validate.ts'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const src = resolve(root, 'src')
const dist = resolve(root, 'dist')

const tokens = loadTokens(readSourceFiles(src))
const violations = validate(tokens)
if (violations.length > 0) {
  console.error(`Token validation failed with ${violations.length} problem(s):\n`)
  for (const v of violations) console.error(`  [${v.rule}] ${v.message}`)
  process.exit(1)
}

const out = buildOutputs(tokens)
mkdirSync(dist, { recursive: true })
for (const name of [
  'tokens.css',
  'tailwind.css',
  'nuxt-ui.css',
  'docs.json',
  'figma.tokens.json',
  'figma.tokens-studio.json',
] as const) {
  writeFileSync(resolve(dist, name), out[name])
}
mkdirSync(resolve(src, 'generated'), { recursive: true })
writeFileSync(resolve(src, 'generated/tokens.ts'), out.generatedTs)
const theme = computeThemeData(tokens)
writeFileSync(resolve(src, 'generated/theme.ts'), themeTs(theme))
writeFileSync(resolve(dist, 'allowed-primary-palettes.json'), `${JSON.stringify(theme, null, 2)}\n`)

const count = new Set(tokens.map((t) => t.path)).size
console.log(
  `Built ${count} tokens: tokens.css, tailwind.css, nuxt-ui.css, docs.json, figma files, generated/tokens.ts`,
)
