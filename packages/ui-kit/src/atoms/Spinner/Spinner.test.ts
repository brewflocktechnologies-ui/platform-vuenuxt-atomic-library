import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { PSpinner } from './index'

describe('PSpinner', () => {
  it('is a status with a text label for screen readers', () => {
    const w = mount(PSpinner)
    expect(w.attributes('role')).toBe('status')
    expect(w.get('.sr-only').text()).toBe('Loading')
  })

  it('takes a custom label and size', () => {
    const w = mount(PSpinner, { props: { label: 'Loading conversations', size: 'xl' } })
    expect(w.get('.sr-only').text()).toBe('Loading conversations')
    expect(w.html()).toContain('size-8')
  })

  it('stops spinning for users who ask for reduced motion', () => {
    expect(mount(PSpinner).html()).toContain('motion-reduce:animate-none')
  })
})
