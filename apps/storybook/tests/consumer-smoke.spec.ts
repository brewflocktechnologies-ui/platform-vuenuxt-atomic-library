import { expect, test } from '@playwright/test'

/**
 * Runs against the app built from the PACKED packages (scripts/pack-consumer.mjs sets CONSUMER_URL).
 * It is skipped when that variable is not set.
 */
const url = process.env.CONSUMER_URL
test.skip(!url, 'CONSUMER_URL is not set; run scripts/pack-consumer.mjs')

test('the packed kit renders the inbox and loads the token CSS and the kit classes', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))

  await page.goto(url!)
  const first = page.getByRole('option').first()
  await first.waitFor()

  // The token CSS arrived with the kit's style.css.
  const tokens = await page.evaluate(() => {
    const s = getComputedStyle(document.documentElement)
    return {
      owner: s.getPropertyValue('--p-owner-ai').trim(),
      bg: s.getPropertyValue('--p-color-bg-default').trim(),
    }
  })
  expect(tokens.owner).not.toBe('')
  expect(tokens.bg).not.toBe('')

  // Tailwind generated the classes written inside the packed kit (through @source), for example the row
  // height token: 4rem comfortable = 64 px.
  expect(Math.round((await first.boundingBox())!.height)).toBe(64)

  expect(errors).toEqual([])
})

test('the tenant colour from ?tenant= reaches the packed kit components', async ({ page }) => {
  await page.goto(`${url}/?tenant=indigo`)
  // The unread count is a solid primary badge.
  const badge = page.getByRole('option').first().locator('.bg-primary').first()
  await badge.waitFor()
  const probe = await page.evaluate(() => {
    const el = document.createElement('div')
    el.style.background = 'var(--ui-primary)'
    document.body.appendChild(el)
    return getComputedStyle(el).backgroundColor
  })
  expect(await badge.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(probe)
  // ...and it is the indigo shade, not Nuxt UI's default green.
  const green = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--ui-color-green-500'),
  )
  expect(probe).not.toBe(green)
})

test('the cached theme is applied before the app code has loaded (no flash)', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'p-theme',
      JSON.stringify({
        primary: 'violet',
        cssVars: { '--ui-color-primary-500': 'oklch(0.541 0.281 293.009)' },
      }),
    )
    localStorage.setItem('vueuse-color-scheme', 'dark')
    localStorage.setItem('p-density', 'compact')
  })
  // Hold back every script bundle, so only the inline pre-paint script can have run.
  await page.route(/\/assets\/.*\.js$/, async (route) => {
    await new Promise((r) => setTimeout(r, 1500))
    await route.continue()
  })
  await page.goto(url!, { waitUntil: 'commit' })
  await page.waitForTimeout(600)

  const state = await page.evaluate(() => ({
    mounted: document.querySelector('#app')?.children.length ?? 0,
    dark: document.documentElement.classList.contains('dark'),
    density: document.documentElement.dataset.density,
    primary: document.documentElement.style.getPropertyValue('--ui-color-primary-500'),
  }))
  expect(state.mounted).toBe(0)
  expect(state).toMatchObject({
    dark: true,
    density: 'compact',
    primary: 'oklch(0.541 0.281 293.009)',
  })
})
