import { palettes } from '@brewflocktechnologies-ui/ui-tokens'
import { CONTRACT } from './contract.js'
import { SHADES } from './palette.js'
import type { PackageFiles } from './types.js'

/** Names of the Tailwind palettes a tenant can ask for with a seed such as `{ primary: 'indigo' }`. */
export const presetNames = (): string[] => Object.keys(palettes)

const oklchParts = (css: string): [number, number, number] => {
  const m = /^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)$/.exec(css)
  if (!m) throw new Error(`Unexpected palette value ${css}`)
  return [Number(m[1]), Number(m[2]), Number(m[3])]
}

/**
 * A tenant package made from a palette name, so the older `{ primary: 'indigo' }` seeds go through the same
 * engine as an uploaded theme. The scale is supplied, not derived, so it is exactly Tailwind's.
 */
export function presetPackage(name: string, tenantId = `preset-${name}`): PackageFiles {
  const palette = (palettes as Record<string, Record<string, { oklch: string }>>)[name]
  if (!palette) throw new Error(`"${name}" is not a Tailwind palette.`)
  const scale = Object.fromEntries(
    SHADES.map((s) => [
      String(s),
      {
        $value: {
          colorSpace: 'oklch',
          components: oklchParts((palette[String(s)] as { oklch: string }).oklch),
        },
      },
    ]),
  )
  return {
    'manifest.json': JSON.stringify({
      schema: CONTRACT.package,
      tenantId,
      name: `Palette ${name}`,
      dtcg: CONTRACT.dtcg,
      tokens: { base: 'tokens/base.tokens.json' },
    }),
    'tokens/base.tokens.json': JSON.stringify({
      color: { $type: 'color', action: { primary: scale } },
    }),
  }
}
