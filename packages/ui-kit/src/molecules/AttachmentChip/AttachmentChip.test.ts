import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { PAttachmentChip } from './index'

describe('PAttachmentChip', () => {
  it('shows the file name, the type and the size', () => {
    const w = mount(PAttachmentChip, { props: { name: 'receipt.pdf', bytes: 2048 } })
    expect(w.text()).toContain('receipt.pdf')
    expect(w.text()).toContain('PDF · 2 KB')
  })

  it('formats sizes', () => {
    expect(mount(PAttachmentChip, { props: { name: 'a.txt', bytes: 512 } }).text()).toContain(
      '512 B',
    )
    expect(
      mount(PAttachmentChip, { props: { name: 'a.txt', bytes: 3.5 * 1024 * 1024 } }).text(),
    ).toContain('3.5 MB')
  })

  it('shows uploading and error states', () => {
    expect(
      mount(PAttachmentChip, { props: { name: 'a.png', status: 'uploading' } }).attributes(
        'data-status',
      ),
    ).toBe('uploading')
    expect(
      mount(PAttachmentChip, { props: { name: 'a.png', status: 'error' } }).attributes(
        'data-status',
      ),
    ).toBe('error')
  })

  it('has a keyboard-reachable remove button that emits remove', async () => {
    const w = mount(PAttachmentChip, { props: { name: 'a.png', removable: true } })
    const button = w.get('button')
    await button.trigger('click')
    expect(w.emitted('remove')).toHaveLength(1)
  })

  it('has no remove button unless it is removable', () => {
    expect(
      mount(PAttachmentChip, { props: { name: 'a.png' } })
        .find('button')
        .exists(),
    ).toBe(false)
  })
})
