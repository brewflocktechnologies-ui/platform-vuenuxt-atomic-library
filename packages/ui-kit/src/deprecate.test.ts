import { afterEach, describe, expect, it, vi } from 'vitest'
import { deprecate, resetDeprecations } from './deprecate'

afterEach(() => {
  resetDeprecations()
  vi.restoreAllMocks()
})

describe('deprecate', () => {
  it('warns once in development, naming the replacement and the removal', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    deprecate('POldBadge', 'PBadge', '2.0.0')
    deprecate('POldBadge', 'PBadge', '2.0.0')
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0]![0]).toBe(
      '[platform-ui] <POldBadge> is deprecated. Use <PBadge> instead. It will be removed in 2.0.0.',
    )
  })

  it('warns separately for each component', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    deprecate('PA', 'PB')
    deprecate('PC', 'PD')
    expect(warn).toHaveBeenCalledTimes(2)
    expect(warn.mock.calls[0]![0]).not.toContain('removed')
  })
})
