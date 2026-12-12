import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import UButton from '@nuxt/ui/components/Button.vue'
import { PButton } from '../src'

const colors = ['primary', 'secondary', 'success', 'info', 'warning', 'error', 'neutral'] as const
const variants = ['solid', 'outline', 'soft', 'subtle', 'ghost', 'link'] as const

describe('PButton renders exactly like UButton', () => {
  for (const color of colors) {
    for (const variant of variants) {
      it(`${color} ${variant}`, () => {
        const props = { color, variant }
        const slots = { default: () => 'Label' }
        expect(mount(PButton, { props, slots }).html()).toBe(
          mount(UButton, { props, slots }).html(),
        )
      })
    }
  }

  it('matches for loading, disabled, block, icon and as link', () => {
    const cases = [
      { loading: true },
      { disabled: true },
      { block: true },
      { icon: 'i-lucide-send', label: 'Send' },
      { to: '/', label: 'Go' },
      { size: 'xs', square: true, icon: 'i-lucide-x' },
    ]
    for (const props of cases) {
      expect(mount(PButton, { props }).html()).toBe(mount(UButton, { props }).html())
    }
  })

  it('forwards scoped slots and class', () => {
    const slots = { leading: () => 'L', default: () => 'D', trailing: () => 'T' }
    const props = { class: 'extra' }
    const kit = mount(PButton, { props, slots }).html()
    expect(kit).toBe(mount(UButton, { props, slots }).html())
    expect(kit).toContain('extra')
  })

  it('forwards click events', async () => {
    let clicks = 0
    const wrapper = mount(PButton, {
      attrs: { onClick: () => clicks++ },
      slots: { default: () => 'Go' },
    })
    await wrapper.trigger('click')
    expect(clicks).toBe(1)
  })
})
