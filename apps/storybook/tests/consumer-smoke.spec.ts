import { expect, test } from '@playwright/test'

/**
 * Runs against the app built from the PACKED packages (scripts/pack-consumer.mjs sets CONSUMER_URL).
 * It is skipped when that variable is not set.
 */
const url = process.env.CONSUMER_URL
test.skip(!url, 'CONSUMER_URL is not set; run scripts/pack-consumer.mjs')

test('the packed kit renders PButton like UButton and loads the token CSS', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))

  await page.goto(url!)
  const kit = page.getByTestId('kit-button')
  await kit.waitFor()
  await expect(kit).toHaveText('Primary')
  // The same button rendered by Nuxt UI directly, next to it.
  const ref = page.getByRole('button', { name: 'Primary' }).first()
  expect(await kit.evaluate((el) => el.outerHTML.replace(/ data-testid="[^"]*"/, ''))).toBe(
    await ref.evaluate((el) => el.outerHTML),
  )

  // Token CSS arrived with the kit's style.css, including Tailwind utilities for chat tokens.
  const tokens = await page.evaluate(() => {
    const s = getComputedStyle(document.documentElement)
    return {
      owner: s.getPropertyValue('--p-owner-ai').trim(),
      bg: s.getPropertyValue('--p-color-bg-default').trim(),
    }
  })
  expect(tokens.owner).not.toBe('')
  expect(tokens.bg).not.toBe('')
  const ownerPaint = await page
    .getByTestId('owner-ai')
    .evaluate((el) => getComputedStyle(el).backgroundColor)
  expect(ownerPaint).not.toBe('rgba(0, 0, 0, 0)')

  expect(errors).toEqual([])
})

test('the tenant colour from ?tenant= reaches the packed kit button', async ({ page }) => {
  await page.goto(`${url}/?tenant=indigo`)
  const kit = page.getByTestId('kit-button')
  await kit.waitFor()
  const probe = await page.evaluate(() => {
    const el = document.createElement('div')
    el.style.background = 'var(--ui-primary)'
    document.body.appendChild(el)
    return getComputedStyle(el).backgroundColor
  })
  expect(await kit.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(probe)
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
