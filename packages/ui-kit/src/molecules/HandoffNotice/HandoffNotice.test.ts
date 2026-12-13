import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { PHandoffNotice } from './index'

describe('PHandoffNotice', () => {
  it('shows the line and its action', () => {
    const w = mount(PHandoffNotice, {
      slots: { default: 'AI is answering', action: '<button>Take over</button>' },
    })
    expect(w.get('span').text()).toBe('AI is answering')
    expect(w.get('button').text()).toBe('Take over')
  })
})
