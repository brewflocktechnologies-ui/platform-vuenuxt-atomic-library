import { expect, test } from '@playwright/test'
import { capture, diffCaptures } from './compare'
import { modes, readStories } from './stories'

const stories = readStories().filter((s) => s.tags.includes('parity'))

test('there are parity stories to check', () => {
  expect(stories.length).toBeGreaterThan(0)
})

for (const story of stories) {
  for (const mode of modes) {
    test(`${story.title} / ${story.name} [${mode}] renders identically to Nuxt UI`, async ({
      page,
    }) => {
      const kit = await capture(page, story.id, mode, 'kit')
      const ref = await capture(page, story.id, mode, 'ref')
      expect(kit.images.size).toBeGreaterThan(0)
      expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(
        mode === 'dark',
      )
      const failures = diffCaptures(kit, ref)
      expect(failures, failures.join('\n')).toEqual([])
    })
  }
}
