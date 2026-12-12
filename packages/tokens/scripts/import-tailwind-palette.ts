/**
 * Imports the Tailwind v4 colour palette (OKLCH) into DTCG primitives.
 * Primitives are never hand-authored: run `pnpm --filter @brewflocktechnologies-ui/ui-tokens tokens:import`.
 * With `--check`, exits 1 if the committed file differs from what the installed Tailwind produces.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { formatHex, parse, converter } from 'culori'

const here = dirname(fileURLToPath(import.meta.url))
const outFile = resolve(here, '../src/primitives/color.json')
const require = createRequire(import.meta.url)
const themeCss = readFileSync(require.resolve('tailwindcss/theme.css'), 'utf8')
const toOklch = converter('oklch')

type ColorValue = {
  colorSpace: 'oklch'
  components: [number, number, number]
  alpha: number
  hex: string
}

const round = (n: number, d: number) => Number(n.toFixed(d))

function toColorValue(css: string): ColorValue {
  const parsed = parse(css)
  if (!parsed) throw new Error(`Cannot parse colour: ${css}`)
  const o = toOklch(parsed)
  return {
    colorSpace: 'oklch',
    components: [round(o.l, 4), round(o.c ?? 0, 4), round(o.h ?? 0, 3)],
    alpha: o.alpha ?? 1,
    hex: formatHex(parsed),
  }
}

const palette: Record<string, Record<string, unknown>> = {}
const re = /--color-([a-z]+)-(\d{2,3}):\s*(oklch\([^;]+\));/g
for (const m of themeCss.matchAll(re)) {
  const [, name, shade, value] = m as unknown as [string, string, string, string]
  ;(palette[name] ??= {})[shade] = {
    $value: toColorValue(value),
    $description: `Tailwind ${name} ${shade}. Primitive: reference from semantic tokens only.`,
  }
}
if (Object.keys(palette).length < 15)
  throw new Error('Tailwind palette import found too few colours')

const out = {
  color: {
    $type: 'color',
    $description:
      'Tailwind CSS v4 palette, imported by scripts/import-tailwind-palette.ts. Do not edit.',
    white: { $value: toColorValue('#ffffff'), $description: 'White.' },
    black: { $value: toColorValue('#000000'), $description: 'Black.' },
    ...palette,
  },
}
const json = JSON.stringify(out, null, 2) + '\n'

if (process.argv.includes('--check')) {
  const current = existsSync(outFile) ? readFileSync(outFile, 'utf8') : ''
  if (current !== json) {
    console.error(
      'src/primitives/color.json is stale. Run: pnpm --filter @brewflocktechnologies-ui/ui-tokens tokens:import',
    )
    process.exit(1)
  }
  console.log('Primitive palette is up to date.')
} else {
  writeFileSync(outFile, json)
  console.log(`Wrote ${Object.keys(palette).length} palettes to src/primitives/color.json`)
}
