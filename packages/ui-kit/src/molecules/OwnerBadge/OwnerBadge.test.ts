import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import UBadge from '@nuxt/ui/components/Badge.vue'
import { platformUiOptionsKey } from '../../options'
import { POwnerBadge } from './index'

const owners = ['ai', 'queue', 'me', 'teammate'] as const

describe('POwnerBadge', () => {
  it('shows a label and an icon for every owner, so colour is never the only signal', () => {
    for (const owner of owners) {
      const w = mount(POwnerBadge, { props: { owner } })
      expect(w.text().length).toBeGreaterThan(0)
      expect(w.find('svg').exists()).toBe(true)
    }
  })

  it('uses the owner colours: ai info, queue warning, me success, teammate neutral', () => {
    const colour = (owner: (typeof owners)[number]) =>
      mount(POwnerBadge, { props: { owner } }).html()
    expect(colour('ai')).toContain('text-info')
    expect(colour('queue')).toContain('text-warning')
    expect(colour('me')).toContain('text-success')
    expect(colour('teammate')).toContain('text-default')
  })

  it('is a subtle Nuxt UI badge with the same classes as UBadge', () => {
    const expected = mount(UBadge, {
      props: { color: 'info', variant: 'subtle', icon: 'i-lucide-bot', label: 'AI' },
    })
    expect(
      mount(POwnerBadge, { props: { owner: 'ai' } })
        .html()
        .replace(' data-owner="ai"', ''),
    ).toBe(expected.html())
  })

  it('can show a teammate by name and keeps the icon', () => {
    const w = mount(POwnerBadge, { props: { owner: 'teammate', name: 'Ada' } })
    expect(w.text()).toBe('Ada')
    expect(w.find('svg').exists()).toBe(true)
  })

  it('takes its labels from the app messages', () => {
    const w = mount(POwnerBadge, {
      props: { owner: 'queue' },
      global: {
        provide: {
          [platformUiOptionsKey as symbol]: {
            locale: 'de',
            timeZone: 'UTC',
            messages: { 'owner.queue': 'Warteschlange' },
          },
        },
      },
    })
    expect(w.text()).toBe('Warteschlange')
  })
})
