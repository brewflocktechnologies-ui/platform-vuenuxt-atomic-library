import { describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import UApp from '@nuxt/ui/components/App.vue'
import { PSignInLayout } from './index'

function render(props: Record<string, unknown> = {}) {
  const events: unknown[] = []
  const wrapper = mount(
    {
      components: { UApp, PSignInLayout },
      setup: () => ({ props, log: (v: unknown) => events.push(v) }),
      template: '<UApp><PSignInLayout v-bind="props" @submit="log" /></UApp>',
    },
    { attachTo: document.body },
  )
  return { wrapper, events }
}

describe('PSignInLayout', () => {
  it('has a title, labelled fields and the right autocomplete, so password managers work', () => {
    const { wrapper } = render({ brand: { name: 'Acme Support' } })
    expect(wrapper.text()).toContain('Sign in')
    expect(wrapper.text()).toContain('Acme Support')
    const email = wrapper.get('input[name="email"]')
    const password = wrapper.get('input[name="password"]')
    expect(email.attributes('autocomplete')).toBe('username')
    expect(password.attributes('autocomplete')).toBe('current-password')
    expect(password.attributes('type')).toBe('password')
    expect(wrapper.find(`label[for="${email.attributes('id')}"]`).exists()).toBe(true)
  })

  it('emits what was typed and leaves signing in to the app', async () => {
    const { wrapper, events } = render()
    await wrapper.get('input[name="email"]').setValue('ada@example.com')
    await wrapper.get('input[name="password"]').setValue('correct horse')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(events).toEqual([{ email: 'ada@example.com', password: 'correct horse' }])
  })

  it('shows single sign-on buttons, and only them when the password is off', () => {
    const { wrapper } = render({
      password: false,
      providers: [{ label: 'Continue with Google', icon: 'i-lucide-globe' }],
    })
    expect(wrapper.text()).toContain('Continue with Google')
    expect(wrapper.find('input[name="password"]').exists()).toBe(false)
  })

  it('shows a failed sign-in as text', () => {
    const { wrapper } = render({ error: 'We could not sign you in.' })
    expect(wrapper.text()).toContain('We could not sign you in.')
  })
})
