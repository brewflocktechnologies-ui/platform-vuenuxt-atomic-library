import { describe, expect, it } from 'vitest'
import { reactive } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import UApp from '@nuxt/ui/components/App.vue'
import { PAgentStatusMenu } from './index'

function render(status = 'online') {
  const props = reactive({ modelValue: status })
  const events: string[] = []
  const wrapper = mount(
    {
      components: { UApp, PAgentStatusMenu },
      setup: () => ({ props, set: (v: string) => (events.push(v), (props.modelValue = v)) }),
      template:
        '<UApp><PAgentStatusMenu v-model="props.modelValue" @update:modelValue="set" /></UApp>',
    },
    { attachTo: document.body },
  )
  return { wrapper, props, events }
}

const open = async (w: ReturnType<typeof mount>) => {
  const trigger = w.get('button')
  await trigger.trigger('pointerdown', { button: 0, pointerType: 'mouse' })
  await trigger.trigger('keydown', { key: 'Enter' })
  await flushPromises()
}

describe('PAgentStatusMenu', () => {
  it('shows the current status in the button, and says what the button is for', () => {
    const { wrapper } = render('busy')
    const button = wrapper.get('button')
    expect(button.text()).toContain('Busy')
    expect(button.attributes('aria-label')).toBe('Your status: Busy')
    expect(button.attributes('aria-haspopup')).toBe('menu')
  })

  it('lists the four statuses in a menu and marks the current one', async () => {
    const { wrapper } = render('away')
    await open(wrapper)
    const menu = document.body.querySelector('[role="menu"]')!
    expect(menu).not.toBeNull()
    const items = [...menu.querySelectorAll('[role="menuitemcheckbox"]')]
    expect(items.map((i) => i.textContent?.trim())).toEqual(['Online', 'Busy', 'Away', 'Offline'])
    expect(items.find((i) => i.textContent?.includes('Away'))!.getAttribute('aria-checked')).toBe(
      'true',
    )
    expect(items.filter((i) => i.getAttribute('aria-checked') === 'true')).toHaveLength(1)
  })

  it('emits the chosen status', async () => {
    const { wrapper, events } = render()
    await open(wrapper)
    const busy = [...document.body.querySelectorAll('[role="menuitemcheckbox"]')].find((i) =>
      i.textContent?.includes('Busy'),
    ) as HTMLElement
    busy.click()
    await flushPromises()
    expect(events).toContain('busy')
  })
})
