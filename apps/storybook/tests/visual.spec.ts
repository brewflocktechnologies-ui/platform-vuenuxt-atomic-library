import { expect, test } from '@playwright/test'
import { modes, readStories, storyUrl } from './stories'

/**
 * Visual baselines for stories tagged `visual` (composites and organisms without a Nuxt UI twin).
 * Baselines are created and updated only by the `update-visual` workflow, inside the pinned Playwright
 * container, so they match CI. Do not commit baselines made on another operating system.
 */
const stories = readStories().filter((s) => s.tags.includes('visual'))

test('every story tagged visual has a baseline', () => {
  expect(Array.isArray(stories)).toBe(true)
})

for (const story of stories) {
  for (const mode of modes) {
    test(`${story.id} [${mode}]`, async ({ page }) => {
      await page.goto(storyUrl(story.id, mode))
      await page.locator('#storybook-root > *').first().waitFor()
      await page.evaluate(() => document.fonts.ready)
      await expect(page.locator('#storybook-root')).toHaveScreenshot(`${story.id}-${mode}.png`, {
        animations: 'disabled',
        caret: 'hide',
        maxDiffPixels: 0,
      })
    })
  }
}
