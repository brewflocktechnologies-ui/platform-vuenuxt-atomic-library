import { describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { PAccountMenu } from './index'

const props = {
  name: 'Ada Lovelace',
  detail: 'Admin · Online',
  status: 'online' as const,
  items: [
    { id: 'status', label: "You're online", hint: 'Go offline', keepOpen: true },
    { id: 'logout', label: 'Log out', tone: 'danger' as const, divider: true },
  ],
}
const items = () => [...document.querySelectorAll<HTMLButtonElement>('[data-part="menu-item"]')]

const open = async () => {
  const w = mount(PAccountMenu, { props, attachTo: document.body })
  await w.get('button').trigger('click')
  await flushPromises()
  return w
}

describe('PAccountMenu', () => {
  it('names the button by the person, their detail and what it opens', () => {
    const w = mount(PAccountMenu, { props })
    const text = w.get('button').text()
    for (const part of ['Ada Lovelace', 'Admin · Online', 'Account menu'])
      expect(text).toContain(part)
  })

  it('keeps the name for screen readers when compact', () => {
    const w = mount(PAccountMenu, { props: { ...props, compact: true } })
    // Hidden from sight, still part of the button's name.
    expect(w.get('strong').element.parentElement?.className).toBe('sr-only')
    expect(w.get('button').text()).toContain('Ada Lovelace')
  })

  it('reports the chosen item, and stays open only when asked to', async () => {
    const w = await open()
    expect(items()).toHaveLength(2)
    expect(items()[0]!.textContent).toContain("You're online")
    expect(items()[0]!.textContent).toContain('Go offline')
    items()[0]!.click()
    await flushPromises()
    expect(w.emitted('select')).toEqual([['status']])
    expect(items()).toHaveLength(2)
    items()[1]!.click()
    await flushPromises()
    expect(w.emitted('select')?.at(-1)).toEqual(['logout'])
    expect(w.emitted('update:open')?.at(-1)).toEqual([false])
  })
})
