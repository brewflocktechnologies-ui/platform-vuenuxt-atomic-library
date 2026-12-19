import { expect, test } from '@playwright/test'
import { modes, readStories, storyUrl } from './stories'

/**
 * Visual baselines for stories tagged `visual`: the four tenant matrix stories (button, badge, text field, card),
 * once for each tenant and mode. 4 stories x 4 tenants x 2 modes = 32 images. Baselines are created and updated
 * only by the `update-visual` workflow, inside the pinned Playwright container, so they match CI, and a design
 * lead approves them before they are merged. Do not commit baselines made on another operating system.
 */
const stories = readStories().filter((s) => s.tags.includes('visual'))
const tenants = ['baseline', 'northstar', 'trailhead', 'bloom'] as const

test('there are 32 baselines to match: four stories, four tenants, two modes', () => {
  expect(stories.length * tenants.length * modes.length).toBe(32)
})

for (const story of stories) {
  for (const tenant of tenants) {
    for (const mode of modes) {
      test(`${story.id} [${tenant}, ${mode}]`, async ({ page }) => {
        await page.goto(storyUrl(story.id, mode, '', { tenant }))
        await page.locator('#storybook-root [data-matrix]').waitFor()
        await page.evaluate(() => document.fonts.ready)
        await expect(page.locator('#storybook-root')).toHaveScreenshot(
          `${story.id}-${tenant}-${mode}.png`,
          { animations: 'disabled', caret: 'hide', maxDiffPixels: 0 },
        )
      })
    }
  }
}
