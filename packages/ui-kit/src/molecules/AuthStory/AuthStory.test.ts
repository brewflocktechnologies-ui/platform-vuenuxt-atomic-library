import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { PAuthStory } from './index'

describe('PAuthStory', () => {
  it('shows the headline in lines, the paragraph, the figures and the picture', () => {
    const w = mount(PAuthStory, {
      props: {
        title: ['Meet your', 'support team.'],
        lead: 'Cited answers.',
        stats: [{ value: '1.2s', note: 'Average reply' }],
      },
      slots: { media: '<img src="x.png" alt="Mascot" />' },
    })
    expect(w.get('h1').findAll('br')).toHaveLength(1)
    expect(w.get('h1').text()).toContain('support team.')
    expect(w.get('li').text()).toContain('Average reply')
    expect(w.get('img').attributes('alt')).toBe('Mascot')
  })

  it('leaves out the figures and the frame when there are none', () => {
    const w = mount(PAuthStory, { props: { title: ['Hello'], lead: 'There.' } })
    expect(w.find('ul').exists()).toBe(false)
    expect(w.find('[data-part="story-media"]').exists()).toBe(false)
  })
})
