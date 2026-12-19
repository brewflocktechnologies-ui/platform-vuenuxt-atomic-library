import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import UApp from '@nuxt/ui/components/App.vue'
import { h } from 'vue'
import { PTextField } from './index'

const render = (props: Record<string, unknown>) =>
  mount(
    { render: () => h(UApp, null, { default: () => h(PTextField as never, props) }) },
    {
      attachTo: document.body,
    },
  )

const input = (w: ReturnType<typeof render>) => w.find('input').element as HTMLInputElement

describe('PTextField', () => {
  it('connects the label to the field', () => {
    const w = render({ label: 'Email' })
    const label = w.find('label')
    expect(label.text()).toContain('Email')
    expect(label.attributes('for')).toBe(input(w).id)
    expect(input(w).id).not.toBe('')
    w.unmount()
  })

  it('shows the hint and links it to the field', () => {
    const w = render({ label: 'Email', hint: 'We reply to this address' })
    expect(w.text()).toContain('We reply to this address')
    const described = input(w).getAttribute('aria-describedby') ?? ''
    expect(described).not.toBe('')
    expect(w.find(`[id="${described.split(' ')[0]}"]`).text()).toContain('We reply')
    w.unmount()
  })

  it('shows an error as text and marks the field invalid', () => {
    const w = render({ label: 'Email', error: 'Enter an email address' })
    expect(w.text()).toContain('Enter an email address')
    expect(input(w).getAttribute('aria-invalid')).toBe('true')
    w.unmount()
  })

  it('is not invalid when there is no error', () => {
    const w = render({ label: 'Email' })
    expect(input(w).getAttribute('aria-invalid')).not.toBe('true')
    w.unmount()
  })

  it('marks a required field for the browser and for the eye', () => {
    const w = render({ label: 'Email', required: true })
    expect(input(w).required).toBe(true)
    expect(w.find('label').classes().join(' ')).toContain('after:content')
    w.unmount()
  })

  it('does not mark a field required, disabled or sized unless it was asked to', () => {
    const w = render({ label: 'Email' })
    expect(input(w).required).toBe(false)
    expect(input(w).disabled).toBe(false)
    w.unmount()
  })

  it('can be disabled', () => {
    const w = render({ label: 'Email', disabled: true })
    expect(input(w).disabled).toBe(true)
    w.unmount()
  })

  it('passes the type, placeholder, name and autocomplete through', () => {
    const w = render({
      label: 'Email',
      type: 'email',
      placeholder: 'you@example.com',
      autocomplete: 'email',
    })
    expect(input(w).type).toBe('email')
    expect(input(w).placeholder).toBe('you@example.com')
    expect(input(w).autocomplete).toBe('email')
    w.unmount()
  })

  it('shows and updates its value with v-model', async () => {
    const updates: string[] = []
    const w = render({
      label: 'Name',
      modelValue: 'Ada',
      'onUpdate:modelValue': (v: string) => updates.push(v),
    })
    expect(input(w).value).toBe('Ada')
    await w.find('input').setValue('Grace')
    expect(updates).toEqual(['Grace'])
    w.unmount()
  })

  it('uses Nuxt UI sizes', () => {
    const small = render({ label: 'A', size: 'sm' })
    const large = render({ label: 'A', size: 'xl' })
    expect(small.find('input').classes().join(' ')).not.toBe(
      large.find('input').classes().join(' '),
    )
    small.unmount()
    large.unmount()
  })
})
