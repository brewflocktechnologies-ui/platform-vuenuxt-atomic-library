import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { PSplitAuthLayout } from './index'

const slots = { brand: 'Brand', actions: 'Actions', story: 'Story', default: 'Card' }

describe('PSplitAuthLayout', () => {
  it('has one main landmark holding the story and the card', () => {
    const w = mount(PSplitAuthLayout, { slots })
    expect(w.findAll('main')).toHaveLength(1)
    expect(w.get('main').attributes('id')).toBe('main-content')
    expect(w.get('[data-side="story"]').text()).toBe('Story')
    expect(w.get('[data-side="card"]').text()).toBe('Card')
    expect(w.get('header').text()).toContain('Brand')
  })

  it('swaps the two sides', async () => {
    const w = mount(PSplitAuthLayout, { slots })
    const card = () => w.get('[data-side="card"]').classes()
    expect(card()).not.toContain('left-0')
    await w.setProps({ flipped: true })
    expect(card()).toContain('left-0')
  })
})
