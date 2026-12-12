import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import UBadge from '@nuxt/ui/components/Badge.vue'
import { PBadge } from './index'

const render = (component: unknown, props: Record<string, unknown>) =>
  mount(component as never, { props, slots: { default: () => 'Badge' } } as never)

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
    color: 'primary',
    variant: 'solid',
  },
  {
    color: 'info',
    variant: 'subtle',
    icon: 'i-lucide-bot',
  },
  {
    color: 'neutral',
    variant: 'outline',
    size: 'lg',
  },
]

describe('PBadge renders exactly like UBadge', () => {
  cases.forEach((props, i) => {
    it(`case ${i + 1}: ${JSON.stringify(props)}`, () => {
      expect(normalize(render(PBadge, props).html())).toBe(normalize(render(UBadge, props).html()))
    })
  })
})
