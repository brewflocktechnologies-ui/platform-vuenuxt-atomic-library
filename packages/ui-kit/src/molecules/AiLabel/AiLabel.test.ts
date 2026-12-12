import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import UApp from '@nuxt/ui/components/App.vue'
import { PAiLabel } from './index'

const render = (props: Record<string, unknown> = {}) =>
  mount({
    components: { UApp, PAiLabel },
    setup: () => ({ props }),
    template: '<UApp><PAiLabel v-bind="props" /></UApp>',
  })

describe('PAiLabel', () => {
  it('always says "AI", with an icon', () => {
    const w = render()
    expect(w.text()).toBe('AI')
    expect(w.find('svg').exists()).toBe(true)
  })

  it('is the info colour', () => {
    expect(render().html()).toContain('text-info')
  })

  it('tells screen readers the sources and the confidence', () => {
    const w = render({ sources: ['Refund policy', 'Order 1042'], confidence: 0.82 })
    expect(w.text()).toContain('AI')
    expect(w.text()).toContain('Based on Refund policy, Order 1042')
    expect(w.text()).toContain('Confidence 82%')
  })

  it('shows nothing extra without sources or confidence', () => {
    expect(render().find('.sr-only').exists()).toBe(false)
  })
})
