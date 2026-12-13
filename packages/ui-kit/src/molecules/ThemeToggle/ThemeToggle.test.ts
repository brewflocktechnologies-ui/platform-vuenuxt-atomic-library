import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { PThemeToggle } from './index'

beforeEach(() => {
  localStorage.clear()
  document.documentElement.className = ''
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  })) as unknown as typeof window.matchMedia
})

describe('PThemeToggle', () => {
  it('switches between light and dark, and says which is pressed', async () => {
    const w = mount(PThemeToggle)
    const button = w.get('button')
    expect(button.attributes('aria-label')).toBe('Switch theme')
    expect(button.attributes('aria-pressed')).toBe('false')
    await button.trigger('click')
    await nextTick()
    expect(button.attributes('aria-pressed')).toBe('true')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(w.find('[data-glyph="sun"]').exists()).toBe(true)
  })
})
