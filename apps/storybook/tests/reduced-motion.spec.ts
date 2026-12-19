import { expect, test } from '@playwright/test'
import { storyUrl } from './stories'

// AGENTS.md: every animation stops for prefers-reduced-motion. A loading PButton spins with Nuxt UI's own
// `animate-spin`, so the kit's style.css sets --animate-spin to none under reduced motion.

const spinning = (page: import('@playwright/test').Page) =>
  page
    .locator('button .animate-spin')
    .first()
    .evaluate((el) => getComputedStyle(el).animationName)

test('a loading PButton stands still when the user asks for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(storyUrl('components-atoms-button--loading', 'light'))
  await page.locator('button .animate-spin').first().waitFor()
  expect(await spinning(page)).toBe('none')
})

test('a loading PButton still spins when the user has no preference', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto(storyUrl('components-atoms-button--loading', 'light'))
  await page.locator('button .animate-spin').first().waitFor()
  expect(await spinning(page)).toBe('spin')
})
