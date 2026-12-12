import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetAnnouncer } from './useAnnouncer'
import { usePageAnnouncer } from './usePageAnnouncer'

beforeEach(resetAnnouncer)
afterEach(() => {
  resetAnnouncer()
  document.body.innerHTML = ''
})

describe('usePageAnnouncer', () => {
  it('sets the title, announces the page and focuses the main area', async () => {
    document.body.innerHTML = '<main id="main-content" tabindex="-1"></main>'
    usePageAnnouncer({ titleSuffix: ' · Platform' }).announcePage('Settings')
    expect(document.title).toBe('Settings · Platform')
    expect(document.activeElement?.id).toBe('main-content')
    await vi.waitFor(() =>
      expect(document.querySelector('[data-platform-announcer="polite"]')?.textContent).toBe(
        'Settings',
      ),
    )
  })

  it('does not fail when there is no main area', () => {
    expect(() => usePageAnnouncer().announcePage('Inbox')).not.toThrow()
  })
})
