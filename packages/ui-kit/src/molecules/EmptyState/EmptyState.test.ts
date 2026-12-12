import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { PEmptyState } from './index'

const kinds = ['no-conversations', 'no-messages', 'no-selection', 'no-results', 'error'] as const

describe('PEmptyState', () => {
  it('says something different and plain for each kind, with an icon', () => {
    const texts = kinds.map((kind) => {
      const w = mount(PEmptyState, { props: { kind } })
      expect(w.find('svg').exists()).toBe(true)
      expect(w.text().length).toBeGreaterThan(10)
      return w.text()
    })
    expect(new Set(texts).size).toBe(kinds.length)
    expect(texts.join(' ')).not.toContain('!')
  })

  it('has a heading', () => {
    expect(
      mount(PEmptyState, { props: { kind: 'no-results' } })
        .find('h2')
        .text(),
    ).toBe('No results')
  })

  it('can override the text', () => {
    const w = mount(PEmptyState, {
      props: {
        kind: 'error',
        title: 'Could not load messages',
        description: 'Check your connection.',
      },
    })
    expect(w.text()).toContain('Could not load messages')
    expect(w.text()).toContain('Check your connection.')
  })

  it('shows actions when given', () => {
    const w = mount(PEmptyState, {
      props: { kind: 'error' },
      slots: { actions: '<button>Try again</button>' },
    })
    expect(w.get('button').text()).toBe('Try again')
  })
})
