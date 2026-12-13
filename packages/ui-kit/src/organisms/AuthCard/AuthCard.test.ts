import { describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { PAuthCard } from './index'

const props = {
  mark: '✦',
  title: 'Welcome back',
  lead: 'Sign in to continue.',
  submitLabel: 'Log in',
  dividerLabel: 'Or log in with',
  providers: ['Google', 'GitHub'],
  switchPrompt: 'No account?',
  switchLabel: 'Sign up',
  switchTo: '/signup',
  showOptions: true,
}
const button = (w: ReturnType<typeof mount>, text: string) =>
  w.findAll('button').find((b) => b.text() === text)!

describe('PAuthCard', () => {
  it('names every field and asks for a name only when creating an account', async () => {
    const w = mount(PAuthCard, { props })
    expect(
      w.findAll('input:not([type="checkbox"])').map((i) => i.attributes('aria-label')),
    ).toEqual(['Email or username', 'Password'])
    await w.setProps({ askName: true, passwordAutocomplete: 'new-password' })
    expect(w.find('input[aria-label="Full name"]').exists()).toBe(true)
    expect(w.get('input[type="password"]').attributes('autocomplete')).toBe('new-password')
  })

  it('reports what is typed, and submitting', async () => {
    const w = mount(PAuthCard, { props })
    await w.get('input[type="email"]').setValue('ada@example.com')
    await w.get('form').trigger('submit')
    expect(w.emitted('update:email')).toEqual([['ada@example.com']])
    expect(w.emitted('submit')).toHaveLength(1)
  })

  it('reports the provider and a forgotten password', async () => {
    const w = mount(PAuthCard, { props })
    await button(w, 'GitHub').trigger('click')
    await button(w, 'Forgot password?').trigger('click')
    expect(w.emitted('provider')).toEqual([['GitHub']])
    expect(w.emitted('forgot')).toHaveLength(1)
  })

  it('links to the other form', () => {
    expect(mount(PAuthCard, { props }).get('a').attributes('href')).toBe('/signup')
  })

  it('cannot be sent while busy', () => {
    const w = mount(PAuthCard, { props: { ...props, busy: true } })
    for (const name of ['Log in', 'Google', 'GitHub'])
      expect(button(w, name).attributes('disabled')).toBeDefined()
  })

  it('moves focus to the heading when the form changes', async () => {
    const w = mount(PAuthCard, { props, attachTo: document.body })
    await w.setProps({ title: 'Join us' })
    await flushPromises()
    expect(document.activeElement).toBe(w.get('h2').element)
  })
})
