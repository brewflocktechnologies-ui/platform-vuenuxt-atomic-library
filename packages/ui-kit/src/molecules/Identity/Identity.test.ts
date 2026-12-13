import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { PIdentity } from './index'

describe('PIdentity', () => {
  it('writes the name and the detail beside a hidden avatar', () => {
    const w = mount(PIdentity, { props: { name: 'Ada Lovelace', detail: 'ada@example.com' } })
    expect(w.get('strong').text()).toBe('Ada Lovelace')
    expect(w.text()).toContain('ada@example.com')
    expect(w.get('[data-part="avatar"]').attributes('aria-hidden')).toBe('true')
    expect(w.get('[data-part="avatar"]').text()).toBe('AL')
  })
})
