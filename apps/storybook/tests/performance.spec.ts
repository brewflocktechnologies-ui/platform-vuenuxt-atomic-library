import { expect, test } from '@playwright/test'
import { storyUrl } from './stories'

// Budgets for the heavy views. They are generous (CI machines are slow); they catch order-of-magnitude regressions.

async function measure(page: import('@playwright/test').Page, id: string, root: string) {
  await page.addInitScript(() => {
    ;(window as unknown as { __long: number[] }).__long = []
    new PerformanceObserver((list) => {
      for (const e of list.getEntries())
        (window as unknown as { __long: number[] }).__long.push(e.duration)
    }).observe({ entryTypes: ['longtask'] })
  })
  const start = Date.now()
  await page.goto(storyUrl(id, 'light'))
  await page.locator(root).first().waitFor()
  const readyMs = Date.now() - start
  await page.waitForTimeout(500)
  const longest = await page.evaluate(() =>
    Math.max(0, ...(window as unknown as { __long: number[] }).__long),
  )
  return { readyMs, longest }
}

test('a list of 1000 conversations renders only what is in view and opens quickly', async ({
  page,
}) => {
  const { readyMs, longest } = await measure(
    page,
    'components-organisms-conversationlist--thousand-conversations',
    '[role="listbox"]',
  )
  const rows = await page.locator('[role="option"]').count()
  expect(rows).toBeGreaterThan(5)
  expect(rows).toBeLessThan(60)
  expect(readyMs).toBeLessThan(8000)
  expect(longest).toBeLessThan(1000)
})

test('scrolling 1000 conversations keeps the page responsive and still shows rows', async ({
  page,
}) => {
  await measure(
    page,
    'components-organisms-conversationlist--thousand-conversations',
    '[role="listbox"]',
  )
  const list = page.locator('[role="listbox"]')
  await list.evaluate((el) => (el.scrollTop = 30000))
  await page.waitForTimeout(300)
  expect(await page.locator('[role="option"]').count()).toBeGreaterThan(5)
  expect(await page.locator('[role="option"]').first().innerText()).toMatch(/Customer \d+/)
})

test('a thread of 500 messages opens at the end within budget', async ({ page }) => {
  const { readyMs, longest } = await measure(
    page,
    'components-organisms-chatthread--five-hundred-messages',
    '[role="log"]',
  )
  await page.waitForTimeout(300)
  const atEnd = await page
    .locator('[role="log"]')
    .evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight < 100)
  expect(atEnd).toBe(true)
  expect(readyMs).toBeLessThan(10000)
  expect(longest).toBeLessThan(3000)
})
