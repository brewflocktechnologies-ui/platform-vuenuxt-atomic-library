/**
 * Builds the machine-readable component list that AI coding agents and the docs read.
 * It combines: components.meta.json (name, layer, lifecycle), the real props and events (from the component, or
 * for a pass-through wrapper from the Nuxt UI component it wraps), the design tokens the source uses, and the
 * usage, accessibility and keyboard notes written in each component's usage page.
 */
import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createChecker } from 'vue-component-meta'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const src = join(root, 'src')
const LAYER_DIR = {
  atom: 'atoms',
  molecule: 'molecules',
  organism: 'organisms',
  template: 'templates',
} as const

interface MetaEntry {
  name: string
  layer: keyof typeof LAYER_DIR
  lifecycle: string
  wraps?: string
  builtFrom?: string[]
  description: string
}

export interface ComponentDoc {
  name: string
  layer: string
  lifecycle: string
  description: string
  wraps?: string
  builtFrom?: string[]
  props: Array<{
    name: string
    type: string
    required: boolean
    default?: string
    description?: string
  }>
  events: Array<{ name: string; type: string }>
  slots: string[]
  tokensUsed: string[]
  usage: { when: string[]; whenNot: string[]; related: string[] }
  accessibility: string[]
  keyboard: string[]
  docs: string
}

export interface ComponentsJson {
  $schema: string
  version: string
  components: ComponentDoc[]
}

/** The bullet list that follows a heading or a bold label in the usage page. */
function bullets(mdx: string, marker: string): string[] {
  const i = mdx.indexOf(marker)
  if (i < 0) return []
  const rest = mdx.slice(i + marker.length)
  const end = rest.search(/\n(?:## |\*\*[A-Z])/)
  return (end < 0 ? rest : rest.slice(0, end))
    .split('\n')
    .filter((l) => l.startsWith('- '))
    .map((l) => l.slice(2).trim())
}

function related(mdx: string): string[] {
  const m = /\*\*Related:\*\*\s*(.+)/.exec(mdx)
  return m ? [...m[1]!.matchAll(/`([^`]+)`/g)].map((x) => x[1]!) : []
}

function tokensIn(source: string): string[] {
  const vars = [...source.matchAll(/--p-[a-z0-9-]+/g)].map((m) => m[0])
  // Tailwind utilities generated from the chat tokens, for example bg-author-note-bg or text-author-note-text.
  const utilities = [
    ...source.matchAll(
      /\b(?:bg|text|border|ring)-((?:author|owner|presence|sla|connection)-[a-z-]+)\b/g,
    ),
  ].map((m) => `--p-${m[1]}`)
  return [...new Set([...vars, ...utilities])].sort()
}

export function buildComponentsJson(): ComponentsJson {
  const meta = JSON.parse(readFileSync(join(src, 'components.meta.json'), 'utf8')) as MetaEntry[]
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { version: string }
  const checker = createChecker(join(root, 'tsconfig.json'), { forceUseTs: true })
  const components: ComponentDoc[] = []

  for (const entry of meta) {
    const name = entry.name.slice(1)
    const dir = join(src, LAYER_DIR[entry.layer], name)
    const vueFile = join(dir, `${name}.vue`)
    const source = readFileSync(vueFile, 'utf8')

    // A wrapper has no props of its own: its props are the Nuxt UI component's.
    const wrapped = /@nuxt\/ui\/components\/([A-Za-z]+)\.vue/.exec(source)?.[1]
    const target =
      entry.wraps && wrapped
        ? realpathSync(
            join(root, 'node_modules/@nuxt/ui/dist/runtime/components', `${wrapped}.vue`),
          )
        : vueFile
    if (target !== vueFile) checker.updateFile(target, readFileSync(target, 'utf8'))
    const m = checker.getComponentMeta(target)

    const mdxFile = join(dir, `${name}.mdx`)
    const mdx = existsSync(mdxFile) ? readFileSync(mdxFile, 'utf8') : ''
    const layerTitle = LAYER_DIR[entry.layer][0]!.toUpperCase() + LAYER_DIR[entry.layer].slice(1)

    components.push({
      name: entry.name,
      layer: entry.layer,
      lifecycle: entry.lifecycle,
      description: entry.description,
      ...(entry.wraps ? { wraps: entry.wraps } : {}),
      ...(entry.builtFrom ? { builtFrom: entry.builtFrom } : {}),
      props: m.props
        .filter((p) => !p.global)
        .map((p) => ({
          name: p.name,
          type: p.type,
          required: p.required,
          ...(p.default !== undefined ? { default: p.default } : {}),
          ...(p.description ? { description: p.description } : {}),
        })),
      events: m.events.map((e) => ({ name: e.name, type: e.type })),
      slots: m.slots.map((s) => s.name),
      tokensUsed: tokensIn(source),
      usage: {
        when: bullets(mdx, '**Use it when**'),
        whenNot: bullets(mdx, '**Do not use it when**'),
        related: related(mdx),
      },
      accessibility: bullets(mdx, '## Accessibility'),
      keyboard: bullets(mdx, '## Keyboard'),
      docs: `?path=/docs/components-${layerTitle.toLowerCase()}-${name.toLowerCase()}-usage--docs`,
    })
  }

  return { $schema: './components.schema.json', version: pkg.version, components }
}
