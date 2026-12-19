// Runs the whole pipeline of Step 09 on a sample package, in the browser, with the engine's own code:
//   an agent suggests (here the plain reference agent, not a model), the checker accepts or discards,
//   a patch is built and applied (as a person would in this screen), and the result is validated and compiled.
import {
  applyPatch,
  buildPatch,
  checkSuggestions,
  compile,
  contrastRows,
  parse,
  referenceMappingAgent,
  toolGateway,
  validate,
  type ContrastRow,
  type PackageFiles,
  type Problem,
  type ThemeArtifact,
} from '@brewflocktechnologies-ui/theme-engine'
import cases from '@brewflocktechnologies-ui/theme-engine/ai-eval/mapping-cases.json'
import type { ReviewItem } from './review'

const sample = cases.cases.find((c) => c.id === 'tailwind-1')!

/** A package that names nothing the engine knows: it compiles to the default theme. */
const baselineFiles = (): PackageFiles => ({
  'manifest.json': JSON.stringify({
    schema: 'theme-package/1',
    tenantId: 'northstar',
    name: 'Northstar',
    dtcg: '2025.10',
  }),
})

export interface Candidate {
  tenant: string
  current: ThemeArtifact
  candidate: ThemeArtifact
  items: ReviewItem[]
  /** Why the whole agent output was discarded, when it was. */
  discarded?: string
  contrast: ContrastRow[]
  failedChecks: number
  warnings: Problem[]
  unknown: string[]
  defaulted: string[]
  files: PackageFiles
}

const text = (value: unknown): string => (typeof value === 'string' ? value : JSON.stringify(value))

export function buildCandidate(): Candidate {
  const files = sample.files as PackageFiles
  const { theme } = parse(files)
  if (!theme) throw new Error('The sample package does not parse')
  const policy = { stage: 'a' as const }
  const output = referenceMappingAgent({
    theme,
    policy,
    tools: toolGateway('mapping'),
    comments: [],
  })
  const check = checkSuggestions(output, theme, policy)

  const all = [...check.accepted, ...check.needsPerson]
  const items: ReviewItem[] = all.map((s, n) => ({
    id: `s${n + 1}`,
    sourceToken: s.sourceToken,
    canonicalTarget: s.canonicalTarget,
    confidence: s.confidence,
    reason: s.reason,
    evidence: s.evidence[0]!,
    value: text(s.proposedValue),
    needsPerson: s.needsPerson,
    decision: 'pending',
  }))

  const applied = applyPatch(files, buildPatch(all))
  if (!applied.ok) throw new Error(applied.reason)
  const checked = validate(applied.files, { stage: 'a' })
  const built = compile(applied.files, { stage: 'a' })
  const base = compile(baselineFiles(), { stage: 'a' })
  if (!built.ok || !base.ok) throw new Error('The sample does not compile')
  const contrast = contrastRows(built.artifact)

  return {
    tenant: built.artifact.name,
    current: base.artifact,
    candidate: built.artifact,
    items,
    discarded: check.ok ? undefined : check.problems.map((p) => p.message).join(' '),
    contrast,
    failedChecks: checked.errors.length + contrast.filter((r) => !r.pass).length,
    warnings: checked.warnings,
    unknown: checked.report.unknown,
    defaulted: checked.report.defaulted,
    files: applied.files,
  }
}
