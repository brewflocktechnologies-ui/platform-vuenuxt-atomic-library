import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import UApp from '@nuxt/ui/components/App.vue'
import UButton from '@nuxt/ui/components/Button.vue'
import UTooltip from '@nuxt/ui/components/Tooltip.vue'
import { PIconButton } from './index'

const render = (props: Record<string, unknown>, attrs: Record<string, unknown> = {}) =>
  mount({
    components: { UApp, PIconButton },
    setup: () => ({ props, attrs }),
    template: '<UApp><PIconButton v-bind="{ ...props, ...attrs }" /></UApp>',
  })

describe('PIconButton', () => {
  it('names the button from its label and shows only the icon', () => {
    const button = render({ label: 'Send reply', icon: 'i-lucide-send' }).get('button')
    expect(button.attributes('aria-label')).toBe('Send reply')
    expect(button.text()).toBe('')
    expect(button.find('svg').exists()).toBe(true)
  })

  it('renders like a square ghost neutral UButton with the same icon', () => {
    const expected = mount({
      components: { UApp, UButton, UTooltip },
      template:
        '<UApp><UTooltip text="Send reply"><UButton icon="i-lucide-send" aria-label="Send reply" square color="neutral" variant="ghost" /></UTooltip></UApp>',
    })
    expect(render({ label: 'Send reply', icon: 'i-lucide-send' }).html()).toBe(expected.html())
  })

  it('passes other UButton props through', () => {
    const button = render(
      { label: 'Close', icon: 'i-lucide-x' },
      { color: 'error', variant: 'soft', disabled: true },
    ).get('button')
    expect(button.attributes('disabled')).toBeDefined()
    expect(button.classes().join(' ')).toContain('text-error')
  })

  it('forwards click events', async () => {
    let clicks = 0
    const wrapper = render({ label: 'Close', icon: 'i-lucide-x' }, { onClick: () => clicks++ })
    await wrapper.get('button').trigger('click')
    expect(clicks).toBe(1)
  })
})
