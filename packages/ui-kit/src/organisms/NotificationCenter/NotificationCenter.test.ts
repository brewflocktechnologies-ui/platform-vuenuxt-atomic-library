import { describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { PNotificationCenter } from './index'

const items = [
  { id: '1', title: 'New handoff', detail: '2m ago · Inbox', unread: true },
  { id: '2', title: 'Report ready', detail: '1h ago · Analytics' },
]
const panel = () => document.querySelector<HTMLElement>('[data-part="notification-panel"]')!
const button = (name: string) =>
  [...panel().querySelectorAll('button')].find(
    (b) => b.textContent?.trim() === name || b.getAttribute('aria-label') === name,
  )!

const open = async (props: Record<string, unknown>) => {
  const w = mount(PNotificationCenter, { props: { items, ...props }, attachTo: document.body })
  await w.get('button').trigger('click')
  await flushPromises()
  return w
}

describe('PNotificationCenter', () => {
  it('says on the bell when something is unread', async () => {
    const w = mount(PNotificationCenter, { props: { items } })
    expect(w.get('button').attributes('aria-label')).toBe('Notifications, unread')
    await w.setProps({ items: [items[1]!] })
    expect(w.get('button').attributes('aria-label')).toBe('Notifications')
  })

  it('lists the items and asks to mark or clear them', async () => {
    const w = await open({})
    expect(panel().querySelectorAll('li')).toHaveLength(2)
    button('Mark all read').click()
    button('Clear all').click()
    expect(w.emitted('markAllRead')).toHaveLength(1)
    expect(w.emitted('clearAll')).toHaveLength(1)
    button('Close notifications').click()
    await flushPromises()
    expect(w.emitted('update:open')?.at(-1)).toEqual([false])
  })

  it('says when there is nothing', async () => {
    await open({ items: [] })
    expect(panel().textContent).toContain('All caught up')
  })

  it('offers to try again after a failure', async () => {
    const w = await open({ items: [], state: 'error' })
    expect(panel().textContent).toContain('Notifications could not be loaded.')
    button('Try again').click()
    expect(w.emitted('retry')).toHaveLength(1)
  })

  it('shows placeholders while loading', async () => {
    await open({ items: [], state: 'loading' })
    expect(panel().querySelector('[role="status"]')?.textContent).toContain('Loading notifications')
  })
})
