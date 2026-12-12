import { expect, test } from '@playwright/test'
import { modes, readStories, storyUrl } from './stories'

// "Stories as tests": every story must render without page errors, in both modes.
const stories = readStories().filter((s) => !s.tags.includes('selftest'))

for (const story of stories) {
  for (const mode of modes) {
    test(`${story.id} [${mode}] renders`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text())
      })
      await page.goto(storyUrl(story.id, mode))
      await page.locator('#storybook-root > *').first().waitFor()
      expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(
        mode === 'dark',
      )
      expect(errors).toEqual([])
    })
  }
}
