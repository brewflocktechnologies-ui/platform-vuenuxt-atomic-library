import type { StoryObj } from '@storybook/vue3-vite'
import { h, type Component } from 'vue'

type Props = Record<string, unknown>

export interface ParityOptions {
  /** The kit component. */
  kit: Component
  /** The raw Nuxt UI component it wraps. */
  reference: Component
  /** Default slot text for both components. */
  label?: string | { tag: string; text: string }
}

export interface ParityGroup {
  /** Axes to combine: every combination becomes one pair. */
  matrix?: Record<string, unknown[]>
  /** Extra hand-written prop sets. */
  cases?: Props[]
  /** Interaction states the test applies to both sides before comparing. */
  states?: Array<'hover' | 'focus'>
  /** Props every pair shares. */
  base?: Props
}

function combine(matrix: Record<string, unknown[]>): Props[] {
  return Object.entries(matrix).reduce<Props[]>(
    (acc, [key, values]) => acc.flatMap((p) => values.map((v) => ({ ...p, [key]: v }))),
    [{}],
  )
}

// Fixed integer-sized cells at integer positions: the screenshots of the two sides then differ only if
// the rendering differs, never because of sub-pixel layout.
const CELL = 'flex h-20 w-56 items-center justify-start p-2'

const caseName = (props: Props) =>
  Object.entries(props)
    .map(([k, v]) => (v === true ? k : `${k}=${String(v)}`))
    .join(' ') || 'default'

/**
 * A story that renders each prop set twice, kit and raw Nuxt UI, side by side.
 * The pixel gate (tests/parity.spec.ts) requires both to render identically.
 */
export function parityStory(opts: ParityOptions, group: ParityGroup): StoryObj {
  const sets = [...(group.matrix ? combine(group.matrix) : []), ...(group.cases ?? [])].map(
    (p) => ({
      ...group.base,
      ...p,
    }),
  )
  return {
    parameters: { parity: { states: group.states ?? [] } },
    render: () => () => {
      // The test loads the story once per side, so both renderings sit at the same page position.
      // Without the parameter, a person reviewing the story sees both side by side.
      const only = new URLSearchParams(location.search).get('parity-side')
      const sides = [
        { side: 'kit', component: opts.kit },
        { side: 'ref', component: opts.reference },
      ].filter((x) => !only || x.side === only)
      return h(
        'div',
        {
          'data-parity-grid': '',
          'data-states': (group.states ?? []).join(','),
          class: 'flex flex-wrap gap-4',
        },
        sets.map((props) => {
          const name = caseName(props)
          const label = opts.label
          const slot = label
            ? { default: () => (typeof label === 'string' ? label : h(label.tag, label.text)) }
            : undefined
          return h('div', { 'data-case': name, key: name, class: 'flex flex-col gap-1' }, [
            h('div', { class: 'text-xs text-muted' }, name),
            h(
              'div',
              { class: 'flex items-center gap-3' },
              sides.map((x) =>
                h('div', { 'data-parity': x.side, class: CELL }, [h(x.component, props, slot)]),
              ),
            ),
          ])
        }),
      )
    },
  }
}
