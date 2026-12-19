/**
 * Contrast gate for the base theme and sample tenant themes, in light and dark mode.
 *
 *   tsx scripts/contrast.ts            check (CI): fails on an unwaived pair, a pair below its waiver floor,
 *                                      or a waiver that is no longer needed
 *   tsx scripts/contrast.ts --write    also (re)write docs/contrast-audit.md and add waivers for new failures
 *
 * A waiver records that a Nuxt UI default pair is below WCAG AA. The kit must look exactly like Nuxt UI,
 * so a failing default is documented with a usage rule instead of being changed. A tenant theme may not
 * be worse than the waiver's floor (the base ratio).
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { themePairs, type Mode, type Pair } from '../src/contrast/index.ts'
import { loadTokens, readSourceFiles, Resolver } from '../build/model.ts'
import { computeThemeData, makeColorOf, TENANT_FOCUS_MIN } from '../build/theme.ts'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const repo = resolve(root, '../..')
const waiverFile = resolve(root, 'src/a11y-waivers.json')
const auditFile = resolve(repo, 'docs/contrast-audit.md')

const tokens = loadTokens(readSourceFiles(resolve(root, 'src')))
const r = new Resolver(tokens)
const theme = computeThemeData(tokens)

interface Waiver {
  ratio: number
  floor: number
  needed: number
  reason: string
  usageRule: string
  /** Name of the person who approved the waiver. `null` until the design lead signs off. */
  approvedBy: string | null
}
type Waivers = Record<string, Waiver>

const colorOf = (mode: Mode, primary?: string) => makeColorOf(r, mode, primary)

const seeds = Object.entries(theme.palettes)
  .filter(([, v]) => v.allowed)
  .map(([k]) => k)
  .filter((k) => k !== theme.base)
  .slice(0, 10)

const floor2 = (n: number) => Math.floor(n * 100) / 100

function usageRule(id: string): { reason: string; usageRule: string } {
  if (id.endsWith('.solid'))
    return {
      reason: 'Nuxt UI default: inverted text on the solid colour',
      usageRule:
        'Never use solid fill as the only signal. Pair it with an icon or label, and keep the text short.',
    }
  if (id.endsWith('.soft') || id.endsWith('.text'))
    return {
      reason: 'Nuxt UI default: coloured text on the page or on its tint',
      usageRule:
        'Do not carry long or critical copy in this colour. Use text-default for the sentence and the colour for an icon or short label.',
    }
  if (id.startsWith('focus.'))
    return {
      reason: 'Nuxt UI default focus indicator',
      usageRule:
        'Keyboard users must still see which control has focus. Do not remove or restyle the focus outline.',
    }
  if (id.startsWith('boundary.'))
    return {
      reason: 'Nuxt UI default input outline',
      usageRule:
        'Inputs always carry a visible label, and their state is shown with text or an icon as well as the outline.',
    }
  return {
    reason: 'Nuxt UI default text colour',
    usageRule:
      'Use only for supplementary text (placeholders, helper text, timestamps), never for the only copy that explains an action.',
  }
}

const readWaivers = (): Waivers =>
  existsSync(waiverFile)
    ? (JSON.parse(readFileSync(waiverFile, 'utf8')) as { waivers: Waivers }).waivers
    : {}

const write = process.argv.includes('--write')
const waivers = readWaivers()

interface Row extends Pair {
  mode: Mode
  theme: string
}
const rows: Row[] = []
for (const mode of ['light', 'dark'] as const) {
  for (const p of themePairs(colorOf(mode))) rows.push({ ...p, mode, theme: 'base' })
  for (const seed of seeds) {
    for (const p of themePairs(colorOf(mode, seed))) rows.push({ ...p, mode, theme: seed })
  }
}

if (write) {
  for (const row of rows.filter((x) => x.theme === 'base' && x.ratio < x.needed)) {
    const key = `${row.id}@${row.mode}`
    waivers[key] ??= {
      ratio: Math.round(row.ratio * 100) / 100,
      floor: floor2(row.ratio),
      needed: row.needed,
      ...usageRule(row.id),
      approvedBy: null,
    }
  }
}

const errors: string[] = []
for (const row of rows) {
  if (row.ratio >= row.needed) continue
  const key = `${row.id}@${row.mode}`
  const w = waivers[key]
  if (!w)
    errors.push(
      `[${row.theme}] ${key}: ${row.ratio.toFixed(2)}:1 is below ${row.needed}:1 and has no waiver`,
    )
  else {
    // A tenant's focus indicator only has to stay visible; Nuxt UI's own is waived for every palette.
    const floor =
      row.id.startsWith('focus.') && row.theme !== 'base'
        ? Math.min(w.floor, TENANT_FOCUS_MIN)
        : w.floor
    if (row.ratio < floor)
      errors.push(`[${row.theme}] ${key}: ${row.ratio.toFixed(2)}:1 is below the floor ${floor}:1`)
  }
}
const baseKeys = new Set(
  rows.filter((x) => x.theme === 'base' && x.ratio < x.needed).map((x) => `${x.id}@${x.mode}`),
)
for (const key of Object.keys(waivers)) {
  if (!baseKeys.has(key))
    errors.push(`${key}: the waiver is not needed any more (the pair passes). Remove it`)
}

if (write) {
  const sorted = Object.fromEntries(Object.entries(waivers).sort(([a], [b]) => a.localeCompare(b)))
  writeFileSync(waiverFile, JSON.stringify({ waivers: sorted }, null, 2) + '\n')
  const base = rows.filter((x) => x.theme === 'base')
  const lines = [
    '# Contrast audit',
    '',
    `Generated by \`packages/tokens/scripts/contrast.ts --write\`. Do not edit. Base theme: Nuxt UI defaults. Sample tenant themes checked in CI: ${seeds.join(', ')}.`,
    '',
    'Text must reach 4.5:1 and component boundaries and focus indicators 3:1 (WCAG 2.2 AA, 1.4.3 and 1.4.11). The kit must look exactly like Nuxt UI, so a failing Nuxt UI default is **waived with a usage rule** rather than recoloured. A tenant theme may not be worse than the waiver floor.',
    '',
    `**${baseKeys.size} of ${base.length} pairs fail.** ${Object.values(waivers).filter((w) => !w.approvedBy).length} waivers still need the design lead's approval (\`approvedBy\` in \`src/a11y-waivers.json\`).`,
    '',
    '| Pair | Mode | Where it is used | Ratio | Needed | Result |',
    '| --- | --- | --- | --- | --- | --- |',
    ...base.map((x) => {
      const key = `${x.id}@${x.mode}`
      const result =
        x.ratio >= x.needed
          ? 'Pass'
          : waivers[key]
            ? `Waived (floor ${waivers[key]!.floor}:1)`
            : 'Fail'
      return `| \`${x.id}\` | ${x.mode} | ${x.use} | ${x.ratio.toFixed(2)}:1 | ${x.needed}:1 | ${result} |`
    }),
    '',
    '## Usage rules for waived pairs',
    '',
    ...Object.entries(waivers).map(([k, w]) => `- \`${k}\` (${w.ratio}:1): ${w.usageRule}`),
    '',
  ]
  writeFileSync(auditFile, lines.join('\n'))
  console.log(`Wrote ${auditFile} and ${waiverFile}`)
}

const failingBase = baseKeys.size
console.log(
  `Checked ${rows.length} pairs across ${seeds.length + 1} themes x 2 modes. Base theme: ${failingBase} Nuxt UI default pairs below AA (all waived: ${errors.length === 0}).`,
)
const pending = Object.values(waivers).filter((w) => !w.approvedBy).length
if (pending) console.log(`${pending} waivers are waiting for the design lead's approval.`)
if (errors.length) {
  console.error(`\nContrast check failed:\n${errors.map((e) => `  ${e}`).join('\n')}`)
  process.exit(1)
}
