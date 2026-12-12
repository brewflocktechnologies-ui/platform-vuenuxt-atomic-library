import { beforeEach, describe, expect, it, vi } from 'vitest'

const add = vi.fn()
const remove = vi.fn()
const clear = vi.fn()
vi.mock('@nuxt/ui/composables', () => ({ useToast: () => ({ add, remove, clear }) }))

const { usePlatformToast } = await import('./usePlatformToast')

beforeEach(() => vi.clearAllMocks())

describe('usePlatformToast', () => {
  it('adds a toast with an icon for its colour, a close button and a short duration', () => {
    usePlatformToast().notify({ title: 'Reply sent', color: 'success' })
    expect(add).toHaveBeenCalledWith({
      title: 'Reply sent',
      color: 'success',
      icon: 'i-lucide-circle-check',
      close: true,
      duration: 5000,
    })
  })

  it('keeps an error toast until it is closed', () => {
    usePlatformToast().notify({ title: 'Message not sent', color: 'error' })
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({ duration: 0, icon: 'i-lucide-circle-alert' }),
    )
  })

  it('is neutral by default, with no icon of its own', () => {
    usePlatformToast().notify({ title: 'Saved' })
    expect(add).toHaveBeenCalledWith(expect.objectContaining({ color: 'neutral', icon: undefined }))
  })

  it('lets the caller choose the icon', () => {
    usePlatformToast().notify({ title: 'Copied', icon: 'i-lucide-copy' })
    expect(add).toHaveBeenCalledWith(expect.objectContaining({ icon: 'i-lucide-copy' }))
  })

  it('removes and clears', () => {
    const t = usePlatformToast()
    t.remove(7)
    t.clear()
    expect(remove).toHaveBeenCalledWith('7')
    expect(clear).toHaveBeenCalled()
  })
})
