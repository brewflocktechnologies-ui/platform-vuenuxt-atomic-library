/**
 * Finds differences between the tokens in this repository and the tokens in the design tool.
 *
 *   tsx scripts/drift.ts [--export design/figma-export.json] [--markdown]
 *
 * The repository is the source of truth. The designer exports the Figma variables (Tokens Studio format, the same
 * as dist/figma.tokens-studio.json) and commits the export. A difference means the tool changed without a pull
 * request, or the repository changed without a re-import. Exits 1 on drift.
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export interface Leaf {
  value: unknown
  type?: string
}
export type Flat = Map<string, Leaf>

/** Flattens a Tokens Studio file into `set/path` -> leaf. `$metadata` and `$themes` are ignored. */
export function flatten(doc: Record<string, unknown>): Flat {
  const out: Flat = new Map()
  const walk = (node: unknown, path: string[]) => {
    if (typeof node !== 'object' || node === null) return
    const o = node as Record<string, unknown>
    if ('value' in o) {
      out.set(path.join('/'), { value: o.value, type: o.type as string | undefined })
      return
    }
    for (const [k, v] of Object.entries(o)) walk(v, [...path, k])
  }
  for (const [set, tree] of Object.entries(doc)) if (!set.startsWith('$')) walk(tree, [set])
  return out
}

export interface Drift {
  /** In the design tool but not in the repository. */
  onlyInDesign: string[]
  /** In the repository but not in the design tool. */
  onlyInRepo: string[]
  changed: Array<{ token: string; repo: unknown; design: unknown }>
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

export function compare(repo: Flat, design: Flat): Drift {
  const drift: Drift = { onlyInDesign: [], onlyInRepo: [], changed: [] }
  for (const [key, leaf] of repo) {
    const d = design.get(key)
    if (!d) drift.onlyInRepo.push(key)
    else if (!same(leaf.value, d.value) || (leaf.type && d.type && leaf.type !== d.type))
      drift.changed.push({ token: key, repo: leaf.value, design: d.value })
  }
  for (const key of design.keys()) if (!repo.has(key)) drift.onlyInDesign.push(key)
  return drift
}

export const hasDrift = (d: Drift) =>
  d.onlyInDesign.length + d.onlyInRepo.length + d.changed.length > 0

export function markdown(d: Drift): string {
  const list = (items: string[]) =>
    items
      .slice(0, 50)
      .map((i) => `- \`${i}\``)
      .join('\n') + (items.length > 50 ? `\n- … and ${items.length - 50} more` : '')
  return [
    '## Token drift between the repository and the design tool',
    '',
    'The repository is the source of truth. Fix the design tool (re-import `dist/figma.tokens-studio.json`) or open a pull request with the change.',
    '',
    d.changed.length
      ? `### Different value (${d.changed.length})\n${d.changed
          .slice(0, 50)
          .map(
            (c) =>
              `- \`${c.token}\`: repo \`${JSON.stringify(c.repo)}\`, design tool \`${JSON.stringify(c.design)}\``,
          )
          .join('\n')}`
      : '',
    d.onlyInDesign.length
      ? `### Only in the design tool (${d.onlyInDesign.length})\n${list(d.onlyInDesign)}`
      : '',
    d.onlyInRepo.length
      ? `### Only in the repository (${d.onlyInRepo.length})\n${list(d.onlyInRepo)}`
      : '',
  ]
    .filter(Boolean)
    .join('\n\n')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
  const args = process.argv.slice(2)
  const exportPath = resolve(
    root,
    args.includes('--export') ? args[args.indexOf('--export') + 1]! : 'design/figma-export.json',
  )
  const repoPath = resolve(root, 'packages/tokens/dist/figma.tokens-studio.json')
  if (!existsSync(repoPath)) throw new Error('Build the tokens first: pnpm tokens:build')
  if (!existsSync(exportPath)) {
    console.log(
      `No design-tool export at ${exportPath}. Nothing to compare yet: the designer commits one after the first import.`,
    )
    process.exit(0)
  }
  const drift = compare(
    flatten(JSON.parse(readFileSync(repoPath, 'utf8'))),
    flatten(JSON.parse(readFileSync(exportPath, 'utf8'))),
  )
  if (!hasDrift(drift)) {
    console.log('No drift: the design tool matches the repository.')
    process.exit(0)
  }
  console.log(
    args.includes('--markdown')
      ? markdown(drift)
      : `Drift: ${drift.changed.length} different, ${drift.onlyInDesign.length} only in the design tool, ${drift.onlyInRepo.length} only in the repository`,
  )
  process.exit(1)
}
