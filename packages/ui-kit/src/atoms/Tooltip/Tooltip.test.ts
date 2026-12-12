import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import UTooltip from '@nuxt/ui/components/Tooltip.vue'
import UApp from '@nuxt/ui/components/App.vue'
import { PTooltip } from './index'

const render = (component: unknown, props: Record<string, unknown>) =>
  mount({
    components: { UApp, C: component as never },
    setup: () => ({ props }),
    template: '<UApp><C v-bind="props"><button>Hover me</button></C></UApp>',
  })

// Vue and Reka UI generate ids per instance (v-0-1, reka-...). Number them by first appearance so two
// instances compare equal when everything else is.
const normalize = (html: string) => {
  const seen = new Map<string, number>()
  return html.replace(/\b(?:v-\d+(?:-\d+)*|reka-[\w-]+)\b/g, (id) => {
    if (!seen.has(id)) seen.set(id, seen.size)
    return 'id-' + seen.get(id)
  })
}

// The kit component must render exactly what Nuxt UI renders for the same props.
const cases: Array<Record<string, unknown>> = [
  {
    text: 'Help',
  },
  {
    text: 'Send',
    kbds: ['meta', 'enter'],
  },
]

describe('PTooltip renders exactly like UTooltip', () => {
  cases.forEach((props, i) => {
    it(`case ${i + 1}: ${JSON.stringify(props)}`, () => {
      expect(normalize(render(PTooltip, props).html())).toBe(
        normalize(render(UTooltip, props).html()),
      )
    })
  })
})
