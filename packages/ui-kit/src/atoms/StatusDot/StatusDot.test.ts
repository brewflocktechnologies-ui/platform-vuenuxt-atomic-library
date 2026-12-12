import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { PStatusDot } from './index'

describe('PStatusDot', () => {
  it('is an image with an accessible name', () => {
    const w = mount(PStatusDot, { props: { label: 'Online' } })
    expect(w.attributes('role')).toBe('img')
    expect(w.attributes('aria-label')).toBe('Online')
  })

  it('uses a design token for each colour', () => {
    for (const color of [
      'primary',
      'secondary',
      'success',
      'info',
      'warning',
      'error',
      'neutral',
    ] as const) {
      expect(mount(PStatusDot, { props: { label: 'x', color } }).html()).toContain(
        `bg-(--p-color-feedback-${color})`,
      )
    }
  })

  it('is neutral and medium by default and rounds fully', () => {
    const html = mount(PStatusDot, { props: { label: 'x' } }).html()
    expect(html).toContain('bg-(--p-color-feedback-neutral)')
    expect(html).toContain('size-2')
    expect(html).toContain('rounded-full')
  })
})
