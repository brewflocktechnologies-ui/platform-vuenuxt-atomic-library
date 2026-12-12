import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import UAlert from '@nuxt/ui/components/Alert.vue'
import { PAlert } from './index'

const render = (component: unknown, props: Record<string, unknown>) =>
  mount(component as never, { props, slots: {} } as never)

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
    title: 'Heads up',
    description: 'Something needs attention.',
    color: 'warning',
    variant: 'subtle',
    icon: 'i-lucide-triangle-alert',
  },
  {
    title: 'Only a title',
  },
]

describe('PAlert renders exactly like UAlert', () => {
  cases.forEach((props, i) => {
    it(`case ${i + 1}: ${JSON.stringify(props)}`, () => {
      expect(normalize(render(PAlert, props).html())).toBe(normalize(render(UAlert, props).html()))
    })
  })
})
