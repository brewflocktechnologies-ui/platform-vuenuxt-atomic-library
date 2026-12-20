import { pairsFor, floorsFor } from './contrast.js'
import type { ThemeArtifact } from './contract.js'
import { overridesFor, type ValidationResult } from './validate.js'
import type { Problem } from './types.js'

const cell = (s: string) => s.replace(/\\/g, '\\\\').replace(/\|/g, '\\|')

const list = (title: string, items: string[]): string =>
  `## ${title}\n\n${items.length ? items.map((i) => `- ${i}`).join('\n') : 'None.'}\n`

const where = (p: Problem) =>
  p.file ? ` (${p.file}${p.line ? `, line ${p.line}` : ''})` : p.path ? ` (${p.path})` : ''

/** What changed between two artefacts' variables, as lines a reviewer can read. */
export function diffVars(previous: ThemeArtifact['vars'], next: ThemeArtifact['vars']): string[] {
  const out: string[] = []
  for (const group of ['shared', 'light', 'dark'] as const) {
    const a = previous[group]
    const b = next[group]
    for (const key of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) {
      if (a[key] === b[key]) continue
      const label = `${group === 'shared' ? '' : `${group}: `}${key}`
      if (a[key] === undefined) out.push(`Added ${label} = ${b[key]}`)
      else if (b[key] === undefined) out.push(`Removed ${label} (was ${a[key]})`)
      else out.push(`Changed ${label}: ${a[key]} to ${b[key]}`)
    }
  }
  return out
}

/** A Markdown report for the person who approves a theme. */
export function renderReport(
  result: ValidationResult,
  options: { artifact?: ThemeArtifact; previous?: ThemeArtifact } = {},
): string {
  const { normalized, theme } = result
  const lines: string[] = [`# Theme report${theme ? `: ${theme.manifest.name}` : ''}\n`]
  lines.push(
    `Result: **${result.ok ? 'passes' : 'does not pass'}**. ${result.errors.length} errors, ${result.warnings.length} warnings.`,
  )
  if (theme)
    lines.push(`Tenant: ${theme.manifest.tenantId}. Stage: ${normalized?.stage.toUpperCase()}.`)
  if (options.artifact) lines.push(`Revision: ${options.artifact.revision}.`)
  lines.push('')
  lines.push(
    list(
      'Errors',
      result.errors.map(
        (p) => `\`${p.code}\` ${p.message}${where(p)}${p.suggestion ? ` ${p.suggestion}` : ''}`,
      ),
    ),
  )
  lines.push(
    list(
      'Warnings',
      result.warnings.map((p) => `\`${p.code}\` ${p.message}${where(p)}`),
    ),
  )
  lines.push(list('Mapped from the tenant', result.report.mapped))
  if (options.artifact) {
    const kinds: Record<string, string> = {
      logo: 'Logo',
      'logo-dark': 'Dark logo',
      favicon: 'Favicon',
      font: 'Font file',
      icon: 'Icon',
    }
    lines.push(
      list('Files and icons used', [
        ...options.artifact.assets.map(
          (a) => `${kinds[a.kind] ?? a.kind}: ${a.path} (${a.bytes} bytes)`,
        ),
        ...(options.artifact.icons ?? []).map((i) => `Icon for ${i.slot}: ${i.id}`),
      ]),
    )
  }
  lines.push(list('Filled from the Nuxt UI default', result.report.defaulted))
  lines.push(list('Ignored (not part of the contract)', result.report.unknown))

  if (normalized) {
    lines.push('## Contrast\n')
    lines.push('| Pair | Mode | Contrast | Needs | Result |')
    lines.push('| --- | --- | --- | --- | --- |')
    for (const mode of ['light', 'dark'] as const) {
      const floors = floorsFor(mode)
      for (const p of pairsFor(mode, overridesFor(normalized, mode))) {
        const need = floors.get(p.id) as number
        lines.push(
          `| ${cell(p.id)} | ${mode} | ${p.ratio.toFixed(2)}:1 | ${need}:1 | ${p.ratio >= need ? 'Pass' : 'Fail'} |`,
        )
      }
    }
    lines.push('')
  }
  if (options.artifact && options.previous) {
    lines.push(
      list(
        `Changes since revision ${options.previous.revision}`,
        diffVars(options.previous.vars, options.artifact.vars),
      ),
    )
  }
  return lines.join('\n')
}
