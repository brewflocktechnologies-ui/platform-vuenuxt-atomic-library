import { expect, test } from '@playwright/test'
import { storyUrl } from './stories'

// Two of the six design principles have a review test that a browser can run.

test('ownership is always visible: in grayscale every owner still has its own text and an icon', async ({
  page,
}) => {
  await page.goto(storyUrl('components-molecules-ownerbadge--grayscale', 'light'))
  const box = page.getByTestId('grayscale')
  await box.waitFor()
  expect(await box.evaluate((el) => getComputedStyle(el).filter)).toContain('grayscale')
  const badges = box.locator('[data-owner]')
  expect(await badges.count()).toBe(4)
  const labels: string[] = []
  for (let i = 0; i < 4; i++) {
    const badge = badges.nth(i)
    labels.push((await badge.innerText()).trim())
    expect(await badge.locator('svg').count()).toBeGreaterThan(0)
  }
  expect(new Set(labels).size).toBe(4)
})

test('dense but scannable: 12 conversations fit on a 1080p screen in compact density', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1920, height: 1080 })
  await page.goto(
    storyUrl('components-molecules-conversationlistitem--twelve-rows', 'light', '', {
      density: 'compact',
    }),
  )
  const rows = page.getByTestId('rows').locator('button')
  await rows.first().waitFor()
  expect(await rows.count()).toBe(12)
  const first = await rows.first().boundingBox()
  const last = await rows.last().boundingBox()
  // 3rem = 48 px per row in compact density.
  expect(Math.round(first!.height)).toBe(48)
  expect(last!.y + last!.height).toBeLessThanOrEqual(1080)
})

test('comfortable density rows are taller than compact ones', async ({ page }) => {
  const height = async (density: 'comfortable' | 'compact') => {
    await page.goto(
      storyUrl('components-molecules-conversationlistitem--twelve-rows', 'light', '', { density }),
    )
    const first = page.getByTestId('rows').locator('button').first()
    await first.waitFor()
    return Math.round((await first.boundingBox())!.height)
  }
  expect(await height('comfortable')).toBe(64)
  expect(await height('compact')).toBe(48)
})
