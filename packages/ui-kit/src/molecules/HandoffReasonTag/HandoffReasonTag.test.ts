import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { PHandoffReasonTag } from './index'

const reasons = [
  'refund',
  'complaint',
  'human-requested',
  'low-confidence',
  'policy',
  'other',
] as const

describe('PHandoffReasonTag', () => {
  it('has a plain-language label and an icon for every reason', () => {
    const labels = reasons.map((reason) => {
      const w = mount(PHandoffReasonTag, { props: { reason } })
      expect(w.find('svg').exists()).toBe(true)
      return w.text()
    })
    expect(new Set(labels).size).toBe(reasons.length)
    expect(labels).toContain('Refund request')
    expect(labels).toContain('AI was unsure')
  })

  it('is a neutral outline badge, so it never competes with the owner badge', () => {
    const html = mount(PHandoffReasonTag, { props: { reason: 'refund' } }).html()
    expect(html).toContain('ring-inset')
    expect(html).not.toContain('text-error')
  })
})
