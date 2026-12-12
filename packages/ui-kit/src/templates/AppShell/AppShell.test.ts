import { afterEach, describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { resetAnnouncer } from '../../composables/useAnnouncer'
import { setViewport } from '../../../tests/viewport'
import { PAppShell } from './index'

afterEach(resetAnnouncer)

const render = (props: Record<string, unknown> = {}, slot = '<p>Page content</p>') =>
  mount(
    {
      components: { PAppShell },
      setup: () => ({ props }),
      template: `<PAppShell v-bind="props">${slot}</PAppShell>`,
    },
    { attachTo: document.body },
  )

describe('PAppShell', () => {
  it('has a skip link as the first thing a keyboard user reaches, pointing at the main area', () => {
    setViewport(1440)
    const w = render()
    const first = w.find('a')
    expect(first.text()).toBe('Skip to main content')
    expect(first.attributes('href')).toBe('#main-content')
    const main = w.get('main')
    expect(main.attributes('id')).toBe('main-content')
    expect(main.attributes('tabindex')).toBe('-1')
  })

  it('puts the page in the main landmark', () => {
    setViewport(1440)
    expect(render().get('main').text()).toContain('Page content')
  })

  it('shows the tenant brand: name, or a logo with a dark-mode variant', () => {
    setViewport(1440)
    expect(render({ brand: { name: 'Acme Support' } }).text()).toContain('Acme Support')
    const logo = render({
      brand: { name: 'Acme', logoUrl: '/logo.svg', logoDarkUrl: '/logo-dark.svg' },
    })
    const images = logo.findAll('img')
    expect(images.map((i) => i.attributes('src'))).toEqual(['/logo.svg', '/logo-dark.svg'])
    expect(images.every((i) => i.attributes('alt') === 'Acme')).toBe(true)
    expect(images[0]!.classes()).toContain('dark:hidden')
    expect(images[1]!.classes()).toContain('dark:block')
  })

  it('shows the navigation in a named landmark', () => {
    setViewport(1440)
    const w = render({
      navigation: [
        { label: 'Inbox', icon: 'i-lucide-inbox', to: '/inbox' },
        { label: 'Settings', to: '/settings' },
      ],
    })
    const nav = w.get('nav[aria-label="Main navigation"]')
    expect(nav.text()).toContain('Inbox')
    expect(nav.text()).toContain('Settings')
  })

  it('shows the connection banner above the page, only when the connection is not live', () => {
    setViewport(1440)
    expect(render({ connection: 'live' }).find('[data-connection]').exists()).toBe(false)
    expect(
      render({ connection: 'offline' }).get('main [data-connection]').attributes('data-connection'),
    ).toBe('offline')
  })

  it('has the agent status menu', () => {
    setViewport(1440)
    expect(render({ agentStatus: 'busy' }).html()).toContain('Your status: Busy')
  })

  it('creates the live regions at start-up, before anything is announced', async () => {
    setViewport(1440)
    render()
    await flushPromises()
    expect(document.querySelector('[data-platform-announcer="polite"]')).not.toBeNull()
    expect(document.querySelector('[data-platform-announcer="assertive"]')).not.toBeNull()
  })
})
