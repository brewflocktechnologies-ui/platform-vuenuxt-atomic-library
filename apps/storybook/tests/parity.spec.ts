import { expect, test } from '@playwright/test'
import { comparePair } from './compare'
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
      const { failures, captured } = await comparePair(page, story.id, mode)
      expect(captured).toBeGreaterThan(0)
      expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(
        mode === 'dark',
      )
      expect(failures, failures.join('\n')).toEqual([])
    })
  }
}
