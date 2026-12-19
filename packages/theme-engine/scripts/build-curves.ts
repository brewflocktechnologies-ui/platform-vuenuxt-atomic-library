// Writes src/curves.json: the mean OKLCH lightness and chroma at each shade across the Tailwind palettes.
// `pnpm curves:write`. A test recomputes it from the tokens and fails when the file is stale.
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { palettes, shades } from '../../tokens/src/generated/tokens.ts'
import { computeCurves } from '../src/curves.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const curves = computeCurves(palettes as never, shades as readonly string[])
writeFileSync(join(root, 'src/curves.json'), JSON.stringify(curves, null, 2) + '\n')
console.log(`Wrote src/curves.json from ${curves.palettes} palettes.`)
