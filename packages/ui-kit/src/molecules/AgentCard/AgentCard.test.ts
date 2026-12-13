import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { PAgentCard } from './index'

describe('PAgentCard', () => {
  it('shows the status, a heading for the name, the description, the footnote and the action', () => {
    const w = mount(PAgentCard, {
      props: {
        name: 'Triage agent',
        description: 'Sorts new chats.',
        status: 'Active',
        footnote: '142 chats today',
      },
      slots: { action: '<button>Configure</button>' },
    })
    expect(w.get('h2').text()).toBe('Triage agent')
    for (const text of ['Active', 'Sorts new chats.', '142 chats today', 'Configure'])
      expect(w.text()).toContain(text)
  })
})
