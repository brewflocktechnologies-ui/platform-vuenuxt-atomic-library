import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { PBrandMark } from './index'

describe('PBrandMark', () => {
  it('shows the mark and the name, and hides the mark from screen readers', () => {
    const w = mount(PBrandMark, { props: { mark: 'B', name: 'Brewflock' } })
    expect(w.get('[data-part="brand-mark"]').attributes('aria-hidden')).toBe('true')
    expect(w.get('[data-part="brand-name"]').text()).toBe('Brewflock')
  })

  it('keeps the name in the page when compact', () => {
    const w = mount(PBrandMark, { props: { mark: 'B', name: 'Brewflock', compact: true } })
    expect(w.get('[data-part="brand-name"]').classes()).toContain('opacity-0')
    expect(w.text()).toContain('Brewflock')
  })

  it('shows an emblem without a name', () => {
    const w = mount(PBrandMark, { props: { mark: '✦', name: 'Brewflock', variant: 'emblem' } })
    expect(w.find('[data-part="brand-name"]').exists()).toBe(false)
  })
})
