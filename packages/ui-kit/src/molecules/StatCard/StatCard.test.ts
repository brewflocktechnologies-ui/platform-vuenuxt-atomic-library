import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { PStatCard } from './index'

describe('PStatCard', () => {
  it('reads the label, then the value, then the note', () => {
    const w = mount(PStatCard, { props: { label: 'Resolved', value: '64%', note: 'Up 8%' } })
    expect(w.findAll('p').map((p) => p.text())).toEqual(['Resolved', '64%', 'Up 8%'])
    expect(w.find('[data-part="stat-card"]').exists()).toBe(true)
  })

  it('leaves out a missing note', () => {
    expect(mount(PStatCard, { props: { label: 'Open', value: 3 } }).findAll('p')).toHaveLength(2)
  })
})
