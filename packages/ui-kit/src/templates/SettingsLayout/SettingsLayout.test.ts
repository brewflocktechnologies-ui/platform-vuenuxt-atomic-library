import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import UApp from '@nuxt/ui/components/App.vue'
import UDashboardGroup from '@nuxt/ui/components/DashboardGroup.vue'
import { PSettingsLayout } from './index'

const render = (props: Record<string, unknown>) =>
  mount(
    {
      components: { UApp, UDashboardGroup, PSettingsLayout },
      setup: () => ({ props }),
      template:
        '<UApp><UDashboardGroup><PSettingsLayout v-bind="props"><p>Form goes here</p></PSettingsLayout></UDashboardGroup></UApp>',
    },
    { attachTo: document.body },
  )

describe('PSettingsLayout', () => {
  it('has a heading that names the content section', () => {
    const w = render({ title: 'Profile', description: 'How others see you' })
    const h1 = w.get('h1')
    expect(h1.text()).toBe('Profile')
    expect(w.get('section').attributes('aria-labelledby')).toBe(h1.attributes('id'))
    expect(w.text()).toContain('How others see you')
    expect(w.text()).toContain('Form goes here')
  })

  it('shows a named side navigation when given sections', () => {
    const w = render({
      title: 'Profile',
      navigation: [
        { label: 'Profile', to: '/settings' },
        { label: 'Notifications', to: '/settings/notifications' },
      ],
    })
    const nav = w.get('nav[aria-label="Settings"]')
    expect(nav.text()).toContain('Notifications')
  })

  it('has no navigation without sections', () => {
    expect(render({ title: 'Profile' }).find('nav').exists()).toBe(false)
  })
})
