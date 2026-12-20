#!/usr/bin/env node
/**
 * Scaffolds a kit component with everything the definition of done asks for.
 *
 *   pnpm generate atoms Tooltip --wraps Tooltip      a pass-through wrapper around Nuxt UI's UTooltip
 *   pnpm generate molecules OwnerBadge               a component of your own (a composite): a stub to fill in
 *   pnpm generate --spec tools/specs/atoms.json      several components from a spec file
 *
 * It creates, under packages/ui-kit/src/<layer>/<Name>/:
 *   <Name>.vue, index.ts, <Name>.stories.ts, <Name>.mdx, <Name>.test.ts
 * and, for a wrapper, a parity story in apps/storybook/src/parity/ (the pixel gate compares it with Nuxt UI).
 * It also adds the component to the layer index, the registry, the resolver and components.json.
 * It never overwrites an existing component.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const kit = join(root, 'packages/ui-kit/src')
const parityDir = join(root, 'apps/storybook/src/parity')
const LAYERS = ['atoms', 'molecules', 'organisms', 'templates']
const LAYER_LABEL = {
  atoms: 'atom',
  molecules: 'molecule',
  organisms: 'organism',
  templates: 'template',
}
const TITLE = {
  atoms: 'Atoms',
  molecules: 'Molecules',
  organisms: 'Organisms',
  templates: 'Templates',
}

const json = (v) => JSON.stringify(v)
const read = (f) => readFileSync(f, 'utf8')
const write = (f, text) => {
  mkdirSync(dirname(f), { recursive: true })
  writeFileSync(f, text)
}
/** Writes a file only when it does not exist yet. */
const writeNew = (f, text) => {
  if (!existsSync(f)) write(f, text)
}

/** Adds `line` to a file if it is not there yet. */
function appendOnce(file, line, header = '') {
  const current = existsSync(file) ? read(file) : header
  if (!current.includes(line)) write(file, `${current.replace(/\s*$/, '\n')}${line}\n`)
}

function updateRegistry({ layer, name, wraps, uname, description }) {
  appendOnce(join(kit, layer, 'index.ts'), `export { P${name} } from './${name}'`)

  const metaFile = join(kit, 'components.meta.json')
  const meta = JSON.parse(read(metaFile))
  if (!meta.some((m) => m.name === `P${name}`)) {
    meta.push({
      name: `P${name}`,
      layer: LAYER_LABEL[layer],
      lifecycle: 'beta',
      ...(wraps ? { wraps: uname } : {}),
      description,
    })
    meta.sort((a, b) => a.name.localeCompare(b.name))
    write(metaFile, `${JSON.stringify(meta, null, 2)}\n`)
  }

  const resolverFile = join(kit, 'resolver.ts')
  const resolver = read(resolverFile)
  const names = [...resolver.matchAll(/'(P[A-Za-z]+)'/g)]
    .map((m) => m[1])
    .filter((n) => !n.includes('/'))
  const set = [...new Set([...names, `P${name}`])].sort()
  write(
    resolverFile,
    resolver.replace(
      /export const componentNames = \[[^\]]*\] as const/,
      `export const componentNames = [${set.map((n) => `'${n}'`).join(', ')}] as const`,
    ),
  )
}

function vueWrapper({ name, uname, ufile }) {
  return `<script setup lang="ts">
import { computed, useSlots } from 'vue'
import ${uname} from '@nuxt/ui/components/${ufile}.vue'

defineOptions({ name: 'P${name}' })

// No props are declared on purpose. Vue would cast absent boolean props to \`false\` and send them to
// Nuxt UI, which changes its output. Attributes fall through to ${uname} untouched, and the public type is
// ${uname}'s own type (see index.ts).
const slotNames = computed(() => Object.keys(useSlots()))
</script>

<template>
  <${uname} v-bind="$attrs as Record<string, unknown>">
    <template v-for="slotName in slotNames" :key="slotName" #[slotName]="slotData">
      <slot :name="slotName" v-bind="(slotData ?? {}) as Record<string, unknown>" />
    </template>
  </${uname}>
</template>
`
}

function indexWrapper({ name, uname, ufile }) {
  return `import type ${uname} from '@nuxt/ui/components/${ufile}.vue'
import Impl from './${name}.vue'

/** Same props, slots, events and output as Nuxt UI's ${uname}. */
export const P${name} = Impl as unknown as typeof ${uname}
`
}

function vueComposite({ name }) {
  return `<script setup lang="ts">
defineOptions({ name: 'P${name}' })
</script>

<template>
  <!-- Compose Nuxt UI components here. Choose between options Nuxt UI already has; add no styling of your own. -->
  <div><slot /></div>
</template>
`
}

function indexComposite({ name }) {
  return `export { default as P${name} } from './${name}.vue'\n`
}

function stories({ layer, name, slot, slotTag, storyArgs, wraps }) {
  // Nuxt UI's components are generic, which Storybook's strict Meta typing cannot express: type them loosely.
  const component = wraps ? `P${name} as never` : `P${name}`
  const metaType = wraps ? 'Meta' : `Meta<typeof P${name}>`
  const storyType = wraps ? 'StoryObj' : 'StoryObj<typeof meta>'
  const list = storyArgs?.length ? storyArgs : [{ name: 'Default', args: {} }]
  const body = list
    .map(
      (s) => `export const ${s.name}: Story = {
  args: ${json(s.args ?? {})},
  render: (args) => ({
    components: { P${name} },
    setup: () => ({ args }),
    template: ${json(slot ? `<P${name} v-bind="args">${slotTag ? `<${slotTag} type="button">${s.slot ?? slot}</${slotTag}>` : (s.slot ?? slot)}</P${name}>` : `<P${name} v-bind="args" />`)},
  }),
}
`,
    )
    .join('\n')
  return `import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { P${name} } from './index'

const meta = {
  title: 'Components/${TITLE[layer]}/${name}',
  component: ${component},
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies ${metaType}

export default meta
type Story = ${storyType}

${body}`
}

function mdx({ layer, name, uname, usage = {} }) {
  const list = (items) => (items ?? []).map((i) => `- ${i}`).join('\n') || '- (to be written)'
  return `import { Meta } from '@storybook/addon-docs/blocks'

<Meta title="Components/${TITLE[layer]}/${name}/Usage" tags={['lifecycle:beta']} />

# P${name}

**Lifecycle:** beta${uname ? ` · **Wraps:** Nuxt UI \`${uname}\`` : ''}

${usage.summary ?? ''}

## Usage

**Use it when**
${list(usage.when)}

**Do not use it when**
${list(usage.whenNot)}

**Related:** ${(usage.related ?? []).map((r) => `\`${r}\``).join(', ') || 'none'}

## Accessibility

${list(usage.accessibility)}

## Keyboard

${list(usage.keyboard)}
`
}

function kitTest({ name, uname, ufile, testCases, slot, slotTag, inApp }) {
  const slotExpr = slotTag ? `h(${json(slotTag)}, ${json(slot ?? 'Label')})` : json(slot)
  const cases = testCases?.length ? testCases : [{}]
  // The template is written into the generated file as a JSON string, so a quote or a backslash in the slot text
  // cannot end the string early.
  const appTemplate = `<UApp><C v-bind="props">${slotTag ? `<${slotTag}>${slot ?? 'Label'}</${slotTag}>` : (slot ?? '')}</C></UApp>`
  const mountKit = inApp
    ? `(component: unknown, props: Record<string, unknown>) =>
  mount({ components: { UApp, C: component as never }, setup: () => ({ props }), template: ${json(appTemplate)} })`
    : `(component: unknown, props: Record<string, unknown>) =>
  mount(component as never, { props, slots: ${slot ? `{ default: () => ${slotExpr} }` : '{}'} } as never)`
  return `import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
${slotTag ? "import { h } from 'vue'\n" : ''}import ${uname} from '@nuxt/ui/components/${ufile}.vue'
${inApp ? "import UApp from '@nuxt/ui/components/App.vue'\n" : ''}import { P${name} } from './index'

const render = ${mountKit}

// Vue and Reka UI generate ids per instance (v-0-1, reka-...). Number them by first appearance so two
// instances compare equal when everything else is.
const normalize = (html: string) => {
  const seen = new Map<string, number>()
  return html.replace(/\\b(?:v-\\d+(?:-\\d+)*|reka-[\\w-]+)\\b/g, (id) => {
    if (!seen.has(id)) seen.set(id, seen.size)
    return 'id-' + seen.get(id)
  })
}

// The kit component must render exactly what Nuxt UI renders for the same props.
const cases: Array<Record<string, unknown>> = ${JSON.stringify(cases, null, 2)}

describe('P${name} renders exactly like ${uname}', () => {
  cases.forEach((props, i) => {
    it(\`case \${i + 1}: \${JSON.stringify(props)}\`, () => {
      expect(normalize(render(P${name}, props).html())).toBe(normalize(render(${uname}, props).html()))
    })
  })
})
`
}

function parityStory({ name, uname, ufile, slot, slotTag, parityGroups }) {
  const groups = parityGroups?.length ? parityGroups : [{ name: 'Default', cases: [{}] }]
  const body = groups
    .map(
      (g) =>
        `export const ${g.name} = parityStory(opts, ${json({ matrix: g.matrix, cases: g.cases, states: g.states, base: g.base })})\n`,
    )
    .join('\n')
  return `import ${uname} from '@nuxt/ui/components/${ufile}.vue'
import { P${name} } from '@brewflocktechnologies-ui/ui-kit'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

const opts = { kit: P${name}, reference: ${uname}${slot ? `, label: ${slotTag ? json({ tag: slotTag, text: slot }) : json(slot)}` : ''} }

export default {
  title: 'Parity/Components/${name}',
  component: P${name} as never,
  tags: ['parity', '!autodocs'],
} satisfies Meta

${body}`
}

export function generateComponent(spec) {
  const { layer, name } = spec
  if (!LAYERS.includes(layer)) throw new Error(`Layer must be one of ${LAYERS.join(', ')}`)
  if (!/^[A-Z][A-Za-z0-9]+$/.test(name))
    throw new Error('The name must be PascalCase, for example OwnerBadge')
  const dir = join(kit, layer, name)
  if (existsSync(join(dir, `${name}.vue`)) && !spec.existing)
    throw new Error(`${layer}/${name} already exists. Not overwriting.`)

  const wraps = spec.wraps
  const ufile = wraps
  const uname = wraps ? `U${wraps}` : undefined
  const s = { ...spec, ufile, uname, description: spec.description ?? `${name}.` }

  writeNew(join(dir, `${name}.vue`), wraps ? vueWrapper(s) : vueComposite(s))
  writeNew(join(dir, 'index.ts'), wraps ? indexWrapper(s) : indexComposite(s))
  writeNew(join(dir, `${name}.stories.ts`), stories(s))
  writeNew(join(dir, `${name}.mdx`), mdx(s))
  if (wraps) {
    writeNew(join(dir, `${name}.test.ts`), kitTest(s))
    writeNew(join(parityDir, `${name}.stories.ts`), parityStory(s))
  } else {
    write(
      join(dir, `${name}.test.ts`),
      `import { describe, expect, it } from 'vitest'\nimport { mount } from '@vue/test-utils'\nimport { P${name} } from './index'\n\ndescribe('P${name}', () => {\n  it('renders', () => {\n    expect(mount(P${name}).exists()).toBe(true)\n  })\n})\n`,
    )
  }
  updateRegistry(s)
  console.log(`Created ${layer}/${name}${wraps ? ` (wraps ${uname})` : ''}`)
}

// Command line
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const specIdx = args.indexOf('--spec')
  if (specIdx >= 0) {
    const specs = JSON.parse(read(resolve(root, args[specIdx + 1])))
    for (const spec of specs) generateComponent(spec)
  } else {
    const [layer, name] = args.filter(
      (a) => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--wraps',
    )
    const wrapsIdx = args.indexOf('--wraps')
    if (!layer || !name) {
      console.error(
        'Usage: pnpm generate <atoms|molecules|organisms|templates> <Name> [--wraps <NuxtUiComponentFile>]',
      )
      process.exit(1)
    }
    generateComponent({ layer, name, wraps: wrapsIdx >= 0 ? args[wrapsIdx + 1] : undefined })
  }
}
