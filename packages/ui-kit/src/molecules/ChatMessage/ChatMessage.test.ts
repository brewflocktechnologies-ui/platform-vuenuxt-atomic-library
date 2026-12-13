import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import UChatMessage from '@nuxt/ui/components/ChatMessage.vue'
import { PChatMessage } from './index'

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
    id: 'm1',
    role: 'user',
    parts: [
      {
        type: 'text',
        text: 'Hello',
      },
    ],
  },
  {
    id: 'm1',
    role: 'user',
    parts: [
      {
        type: 'text',
        text: 'Hello',
      },
    ],
    side: 'right',
    variant: 'soft',
    color: 'primary',
  },
  {
    id: 'm1',
    role: 'user',
    parts: [
      {
        type: 'text',
        text: 'Hello',
      },
    ],
    variant: 'outline',
  },
]

describe('PChatMessage renders exactly like UChatMessage', () => {
  cases.forEach((props, i) => {
    it(`case ${i + 1}: ${JSON.stringify(props)}`, () => {
      expect(normalize(render(PChatMessage, props).html())).toBe(
        normalize(render(UChatMessage, props).html()),
      )
    })
  })
})
