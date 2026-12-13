import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { PPageHeader } from './index'

describe('PPageHeader', () => {
  it('has the page heading, the explanation and the actions', () => {
    const w = mount(PPageHeader, {
      props: { title: 'AI agents', description: 'What they are doing.' },
      slots: { actions: '<button>Create</button>' },
    })
    expect(w.get('h1').text()).toBe('AI agents')
    expect(w.get('p').text()).toBe('What they are doing.')
    expect(w.get('button').text()).toBe('Create')
  })

  it('leaves out what it was not given', () => {
    const w = mount(PPageHeader, { props: { title: 'People' } })
    expect(w.find('p').exists()).toBe(false)
    expect(w.findAll('header > div')).toHaveLength(1)
  })
})
