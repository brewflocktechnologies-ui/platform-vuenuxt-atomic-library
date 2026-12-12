import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import UApp from '@nuxt/ui/components/App.vue'
import { PErrorPage } from './index'

const render = (props: Record<string, unknown> = {}) =>
  mount(
    {
      components: { UApp, PErrorPage },
      setup: () => ({ props }),
      template: '<UApp><PErrorPage v-bind="props" /></UApp>',
    },
    { attachTo: document.body },
  )

describe('PErrorPage', () => {
  it.each([
    [404, 'Page not found', 'does not exist'],
    [403, 'No access', 'Ask your admin'],
    [500, 'Something went wrong', 'Try again in a moment'],
  ])('says the right thing for %s, in plain words', (status, title, text) => {
    const w = render({ status })
    expect(w.text()).toContain(title)
    expect(w.text()).toContain(text)
    expect(w.text()).not.toContain('!')
  })

  it('reads any other status as a server problem, and shows the status code', () => {
    const w = render({ status: 502 })
    expect(w.text()).toContain('Something went wrong')
    expect(w.text()).toContain('502')
  })

  it('never shows text from the server, so nothing internal can leak', () => {
    const w = render({
      status: 500,
      message: 'ECONNREFUSED 10.0.0.12:5432',
      statusMessage: 'stack trace',
    })
    expect(w.text()).not.toContain('ECONNREFUSED')
    expect(w.text()).not.toContain('stack trace')
  })

  it('has a way back', () => {
    const w = render({ to: '/inbox' })
    const link = w.get('a')
    expect(link.text()).toBe('Back to the inbox')
    expect(link.attributes('href')).toBe('/inbox')
  })
})
