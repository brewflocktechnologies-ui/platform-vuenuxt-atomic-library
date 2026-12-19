#!/usr/bin/env node
/**
 * Docs gate: every kit component has what the definition of done asks for.
 * Fails (exit 1) and lists each missing piece. Step 11 adds checks for props tables and keyboard maps.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const kit = join(root, 'packages/ui-kit/src')
const meta = JSON.parse(readFileSync(join(kit, 'components.meta.json'), 'utf8'))
const LIFECYCLE = ['proposed', 'alpha', 'beta', 'stable', 'deprecated']
const problems = []
let count = 0

for (const layer of ['atoms', 'molecules', 'organisms', 'templates']) {
  const dir = join(kit, layer)
  if (!existsSync(dir)) continue
  for (const name of readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)) {
    count++
    const where = `${layer}/${name}`
    const file = (ext) => join(dir, name, `${name}${ext}`)
    for (const [label, path] of [
      ['component', file('.vue')],
      ['index.ts', join(dir, name, 'index.ts')],
      ['stories', file('.stories.ts')],
      ['usage guidance (mdx)', file('.mdx')],
      ['test', file('.test.ts')],
    ]) {
      if (!existsSync(path)) problems.push(`${where}: missing ${label}`)
    }

    const entry = meta.find((m) => m.name === `P${name}`)
    if (!entry) {
      problems.push(`${where}: P${name} is not in components.meta.json`)
      continue
    }
    if (!entry.description || entry.description.length < 25 || entry.description === `${name}.`)
      problems.push(`${where}: components.meta.json needs a real description`)
    if (!LIFECYCLE.includes(entry.lifecycle))
      problems.push(`${where}: lifecycle must be one of ${LIFECYCLE.join(', ')}`)
    if (entry.lifecycle === 'deprecated' && !entry.replacedBy)
      problems.push(`${where}: a deprecated component must name its replacement (replacedBy)`)

    if (existsSync(file('.stories.ts'))) {
      const stories = readFileSync(file('.stories.ts'), 'utf8')
      if (!stories.includes(`lifecycle:${entry.lifecycle}`))
        problems.push(`${where}: the stories need the tag 'lifecycle:${entry.lifecycle}'`)
    }
    if (existsSync(file('.mdx'))) {
      const mdx = readFileSync(file('.mdx'), 'utf8')
      for (const heading of ['## Usage', '## Accessibility', '## Keyboard']) {
        if (!mdx.includes(heading))
          problems.push(`${where}: the usage page needs a "${heading.slice(3)}" section`)
      }
      if (!mdx.includes(`tags={['lifecycle:${entry.lifecycle}']}`))
        problems.push(
          `${where}: the usage page <Meta> needs tags={['lifecycle:${entry.lifecycle}']} (the sidebar shows it)`,
        )
      if (!mdx.includes(`**Lifecycle:** ${entry.lifecycle}`))
        problems.push(
          `${where}: the usage page must say "Lifecycle: ${entry.lifecycle}", as components.meta.json does`,
        )
      if (!mdx.includes('**Related:**'))
        problems.push(`${where}: the usage page needs a Related line`)
      if (!mdx.includes('**Do not use it when**'))
        problems.push(`${where}: the usage page needs "when not to use it"`)
    }
    if (entry.wraps && !existsSync(join(root, 'apps/storybook/src/parity', `${name}.stories.ts`))) {
      problems.push(
        `${where}: it wraps ${entry.wraps}, so it needs a parity story in apps/storybook/src/parity/${name}.stories.ts`,
      )
    }
  }
}
for (const m of meta) {
  const layerDir = {
    atom: 'atoms',
    molecule: 'molecules',
    organism: 'organisms',
    template: 'templates',
  }[m.layer]
  if (!existsSync(join(kit, layerDir, m.name.slice(1))))
    problems.push(`${m.name} is in components.meta.json but has no folder`)
}

// The four components the PRD names each have a "Tenant matrix" story tagged `visual`, so every tenant and mode is
// rendered for them. Nothing else is tagged `visual`: the images are expensive to review (4 x 4 x 2 = 32).
const MATRIX = {
  'atoms/Button': 'PButton',
  'atoms/Badge': 'PBadge',
  'molecules/TextField': 'PTextField',
  'molecules/Card': 'PCard',
}
for (const [where, component] of Object.entries(MATRIX)) {
  const file = join(kit, where, `${where.split('/')[1]}.stories.ts`)
  const text = existsSync(file) ? readFileSync(file, 'utf8') : ''
  if (!/name: 'Tenant matrix',\s*tags: \['visual'\]/.test(text))
    problems.push(`${where}: ${component} needs a story named 'Tenant matrix' tagged 'visual'`)
}
for (const file of readdirSync(kit, { recursive: true }).filter((f) =>
  String(f).endsWith('.stories.ts'),
)) {
  const rel = String(file).replace(/\\/g, '/')
  const dir = rel.split('/').slice(0, 2).join('/')
  if (!(dir in MATRIX) && /tags: \[[^\]]*'visual'/.test(readFileSync(join(kit, rel), 'utf8')))
    problems.push(`${rel}: only the four tenant matrix stories may be tagged 'visual'`)
}

// The documentation site has all its sections.
const site = join(root, 'apps/storybook/src')
for (const page of [
  'Introduction.mdx',
  'docs/Principles.mdx',
  'docs/Accessibility.mdx',
  'docs/VoiceAndTone.mdx',
  'docs/Microcopy.mdx',
  'docs/Theming.mdx',
  'patterns/ThemeReview.stories.ts',
  ...['Ownership', 'Handoff', 'AiOutput', 'NotesVsReplies', 'RealtimeStates', 'PaneStates'].flatMap(
    (p) => [`patterns/${p}.mdx`, `patterns/${p}.stories.ts`],
  ),
  'foundations/Colors.stories.ts',
  'foundations/Contrast.stories.ts',
  'foundations/Typography.stories.ts',
  'foundations/Layout.stories.ts',
  'foundations/Themes.stories.ts',
]) {
  if (!existsSync(join(site, page))) problems.push(`documentation site: missing ${page}`)
}

// The Theming page has the parts a reader looks for: how it works, what a tenant may change, the matrix and the rules.
const theming = join(site, 'docs/Theming.mdx')
if (existsSync(theming)) {
  const text = readFileSync(theming, 'utf8')
  for (const heading of ['## What a tenant may change', '## Tenant matrix', '## Rules for apps'])
    if (!text.includes(heading))
      problems.push(`docs/Theming.mdx: needs a "${heading.slice(3)}" section`)
}

if (problems.length) {
  console.error(
    `Docs gate failed (${problems.length}):\n${problems.map((p) => `  ${p}`).join('\n')}`,
  )
  process.exit(1)
}
console.log(`Docs gate passed for ${count} components.`)
