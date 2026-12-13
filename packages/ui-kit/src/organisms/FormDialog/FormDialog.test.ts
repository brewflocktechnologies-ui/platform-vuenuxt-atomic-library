import { describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { PFormDialog } from './index'

const open = async (props: Record<string, unknown> = {}) => {
  const w = mount(PFormDialog, {
    props: { open: true, title: 'Create an agent', submitLabel: 'Create agent', ...props },
    slots: { default: '<input name="agent-name" />' },
    attachTo: document.body,
  })
  await flushPromises()
  return w
}
// The dialog is teleported to the end of the page.
const button = (part: string) =>
  document.querySelector<HTMLButtonElement>(`[data-part="${part}"]`) as HTMLButtonElement

describe('PFormDialog', () => {
  it('names the dialog and shows the fields and both buttons', async () => {
    await open()
    const dialog = document.querySelector('[role="dialog"]')!
    expect(dialog.textContent).toContain('Create an agent')
    expect(dialog.querySelector('input[name="agent-name"]')).not.toBeNull()
    expect(button('secondary-action').textContent).toContain('Cancel')
    expect(button('primary-action').textContent).toContain('Create agent')
  })

  it('emits submit when the form is sent', async () => {
    const w = await open()
    document.querySelector('form')!.dispatchEvent(new Event('submit'))
    expect(w.emitted('submit')).toHaveLength(1)
  })

  it('closes on cancel without submitting', async () => {
    const w = await open()
    button('secondary-action').click()
    await flushPromises()
    expect(w.emitted('update:open')).toEqual([[false]])
    expect(w.emitted('submit')).toBeUndefined()
  })

  it('cannot be sent while busy', async () => {
    await open({ busy: true })
    expect(button('primary-action').disabled).toBe(true)
  })
})
