import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { PTypingIndicator } from './index'

describe('PTypingIndicator', () => {
  it('is a status with text for screen readers', () => {
    const w = mount(PTypingIndicator)
    expect(w.attributes('role')).toBe('status')
    expect(w.text()).toBe('Typing')
    expect(w.get('.sr-only').text()).toBe('Typing')
  })

  it('names who is typing and shows it', () => {
    const w = mount(PTypingIndicator, { props: { name: 'Ada' } })
    expect(w.text()).toBe('Ada is typing')
    expect(w.find('.sr-only').exists()).toBe(false)
  })

  it('hides the animated dots from screen readers and stops them for reduced motion', () => {
    const w = mount(PTypingIndicator)
    expect(w.get('[aria-hidden="true"]').html()).toContain('motion-reduce:animate-none')
    expect(w.findAll('.animate-bounce')).toHaveLength(3)
  })
})
