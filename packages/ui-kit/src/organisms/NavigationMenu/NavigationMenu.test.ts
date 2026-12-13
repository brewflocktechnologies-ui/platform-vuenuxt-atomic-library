import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import UNavigationMenu from '@nuxt/ui/components/NavigationMenu.vue'
import { PNavigationMenu } from './index'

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
    orientation: 'vertical',
    items: [
      {
        label: 'Inbox',
        icon: 'i-lucide-inbox',
        active: true,
      },
      {
        label: 'Settings',
        icon: 'i-lucide-settings',
      },
    ],
  },
  {
    orientation: 'vertical',
    items: [
      {
        label: 'Inbox',
        icon: 'i-lucide-inbox',
        active: true,
      },
      {
        label: 'Settings',
        icon: 'i-lucide-settings',
      },
    ],
    collapsed: true,
  },
]

describe('PNavigationMenu renders exactly like UNavigationMenu', () => {
  cases.forEach((props, i) => {
    it(`case ${i + 1}: ${JSON.stringify(props)}`, () => {
      expect(normalize(render(PNavigationMenu, props).html())).toBe(
        normalize(render(UNavigationMenu, props).html()),
      )
    })
  })
})
