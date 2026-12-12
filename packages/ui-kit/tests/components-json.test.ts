import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import Ajv2020 from 'ajv/dist/2020'
import { beforeAll, describe, expect, it } from 'vitest'
import { buildComponentsJson, type ComponentsJson } from '../scripts/components-json'

const root = join(__dirname, '..')
let doc: ComponentsJson

beforeAll(() => {
  doc = buildComponentsJson()
}, 180_000)

describe('components.json', () => {
  it('matches its JSON Schema', () => {
    const ajv = new Ajv2020({ strict: false })
    const validate = ajv.compile(
      JSON.parse(readFileSync(join(root, 'components.schema.json'), 'utf8')),
    )
    expect(validate(doc), JSON.stringify(validate.errors, null, 2)).toBe(true)
  })

  it('lists every component in the registry', () => {
    const names = doc.components.map((c) => c.name)
    const registry = JSON.parse(readFileSync(join(root, 'src/components.meta.json'), 'utf8')).map(
      (m: { name: string }) => m.name,
    )
    expect(names.sort()).toEqual(registry.sort())
    expect(names.length).toBeGreaterThanOrEqual(47)
  })

  it('takes the props of a wrapper from the Nuxt UI component it wraps', () => {
    const button = doc.components.find((c) => c.name === 'PButton')!
    expect(button.wraps).toBe('UButton')
    const props = button.props.map((p) => p.name)
    for (const p of ['color', 'variant', 'size', 'loading', 'disabled', 'icon'])
      expect(props).toContain(p)
  })

  it('takes the props and events of a composite from the component', () => {
    const composer = doc.components.find((c) => c.name === 'PComposer')!
    expect(composer.props.map((p) => p.name)).toEqual(
      expect.arrayContaining(['owner', 'modelValue', 'mode', 'canned']),
    )
    expect(composer.events.map((e) => e.name)).toEqual(
      expect.arrayContaining(['send', 'takeOver', 'claim']),
    )
    expect(composer.props.find((p) => p.name === 'owner')?.type).toContain('ConversationOwner')
  })

  it('names the design tokens a component uses', () => {
    const dot = doc.components.find((c) => c.name === 'PStatusDot')!
    expect(dot.tokensUsed).toContain('--p-color-feedback-success')
    const row = doc.components.find((c) => c.name === 'PConversationListItem')!
    expect(row.tokensUsed).toContain('--p-conversation-row-height')
    const composer = doc.components.find((c) => c.name === 'PComposer')!
    expect(composer.tokensUsed).toContain('--p-author-note-bg')
    expect(composer.tokensUsed).toContain('--p-composer-max-height')
  })

  it('carries the usage notes from the usage page', () => {
    const owner = doc.components.find((c) => c.name === 'POwnerBadge')!
    expect(owner.usage.when.length).toBeGreaterThan(0)
    expect(owner.usage.whenNot.length).toBeGreaterThan(0)
    expect(owner.usage.related).toContain('PBadge')
    expect(owner.accessibility.length).toBeGreaterThan(0)
    expect(doc.components.find((c) => c.name === 'PComposer')!.keyboard.join(' ')).toContain(
      'Enter sends',
    )
  })

  it('gives every component docs, accessibility notes and a keyboard note', () => {
    for (const c of doc.components) {
      expect(c.docs, c.name).toMatch(/^\?path=\/docs\//)
      expect(c.accessibility.length, `${c.name} accessibility`).toBeGreaterThan(0)
      expect(c.keyboard.length, `${c.name} keyboard`).toBeGreaterThan(0)
    }
  })
})
