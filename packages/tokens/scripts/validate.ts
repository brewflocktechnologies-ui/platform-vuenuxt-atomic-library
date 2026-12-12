import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadTokens, readSourceFiles } from '../build/model.ts'
import { validate } from '../build/validate.ts'

const src = resolve(dirname(fileURLToPath(import.meta.url)), '../src')
const tokens = loadTokens(readSourceFiles(src))
const violations = validate(tokens)

if (violations.length > 0) {
  console.error(`Token validation failed with ${violations.length} problem(s):\n`)
  for (const v of violations) console.error(`  [${v.rule}] ${v.message}`)
  process.exit(1)
}
console.log(`Token validation passed (${new Set(tokens.map((t) => t.path)).size} tokens).`)
