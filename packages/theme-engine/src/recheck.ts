import type { Mode } from '@brewflocktechnologies-ui/ui-tokens/contrast'
import { floorsFor, pairsFor, shortfalls, type Overrides } from './contrast.js'
import { compileToCss, ROLE_VAR } from './compile.js'
import { CSS_GZIP_LIMIT, type ThemeArtifact } from './contract.js'
import { gzipSync } from 'fflate'
import { COLOR_TOKEN, ROLE_TOKEN } from './validate.js'
import type { ScaleName } from './normalize.js'

/**
 * The colours an artefact sets in one mode, as the contrast rules take them. The primary colour and the
 * colours with a meaning come from the shade `--ui-<name>` points at. Neutral is left out: only stage B can
 * change it, and the artefact does not say which shade it uses.
 */
export function overridesFromArtifact(artifact: ThemeArtifact, mode: Mode): Overrides {
  const own = artifact.vars[mode]
  const lookup = (key: string): string | undefined => own[key] ?? artifact.vars.shared[key]
  const out: Overrides = {}
  for (const [name, token] of Object.entries(COLOR_TOKEN) as Array<[ScaleName, string]>) {
    if (name === 'neutral') continue
    const ref = own[`--ui-${name}`]
    const shade = ref ? /^var\(--ui-color-[a-z]+-(\d{2,3})\)$/.exec(ref)?.[1] : undefined
    const value = shade ? lookup(`--ui-color-${name}-${shade}`) : undefined
    if (value) out[token] = value
  }
  for (const [role, varName] of Object.entries(ROLE_VAR) as Array<
    [keyof typeof ROLE_TOKEN, string]
  >) {
    const value = own[varName]
    if (value) out[ROLE_TOKEN[role]] = value
  }
  return out
}

export interface RecheckProblem {
  code: 'contrast-too-low' | 'css-too-large'
  message: string
}

/**
 * Judges a stored artefact by today's rules: contrast in both modes and the size of its stylesheet. A different
 * day can have different rules (the floors, an approved waiver), so publishing asks again.
 */
export function recheckArtifact(artifact: ThemeArtifact): RecheckProblem[] {
  const problems: RecheckProblem[] = []
  for (const mode of ['light', 'dark'] as const) {
    for (const { pair, floor } of shortfalls(mode, overridesFromArtifact(artifact, mode)))
      problems.push({
        code: 'contrast-too-low',
        message: `In ${mode} mode, ${pair.use} is ${pair.ratio.toFixed(2)}:1 and needs ${floor}:1 (${pair.id}).`,
      })
  }
  const size = gzipSync(new TextEncoder().encode(compileToCss(artifact)), { level: 9 }).length
  if (size > CSS_GZIP_LIMIT)
    problems.push({
      code: 'css-too-large',
      message: `The stylesheet is ${(size / 1024).toFixed(1)} KB after gzip and may be ${CSS_GZIP_LIMIT / 1024} KB.`,
    })
  return problems
}

export interface ContrastRow {
  id: string
  /** What the pair is, in words: "Primary text on the page". */
  use: string
  mode: Mode
  ratio: number
  /** The floor this pair must reach. */
  needed: number
  pass: boolean
}

/**
 * Every checked pair of an artefact in both modes, for a person to read: the same pairs and floors as
 * `recheckArtifact`, passing ones included. Neutral colours are left out, as there.
 */
export function contrastRows(artifact: ThemeArtifact): ContrastRow[] {
  const rows: ContrastRow[] = []
  for (const mode of ['light', 'dark'] as const) {
    const floor = floorsFor(mode)
    for (const pair of pairsFor(mode, overridesFromArtifact(artifact, mode))) {
      const needed = floor.get(pair.id) as number
      rows.push({
        id: pair.id,
        use: pair.use.charAt(0).toUpperCase() + pair.use.slice(1),
        mode,
        ratio: Math.round(pair.ratio * 100) / 100,
        needed,
        pass: pair.ratio >= needed,
      })
    }
  }
  return rows
}
