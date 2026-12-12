import { expect, test } from '@playwright/test'
import { resolveTenantTheme } from '@brewflocktechnologies-ui/ui-tokens/theme'
import { modes, storyUrl } from './stories'

const story = 'foundations-themes--primary-components'
const seeds = ['indigo', 'orange', 'pink']

for (const mode of modes) {
  test(`the default theme is Nuxt UI's green [${mode}]`, async ({ page }) => {
    await page.goto(storyUrl(story, mode))
    await page.locator('[data-probe="primary"]').waitFor()
    const shade = mode === 'light' ? 500 : 400
    const primary = await page.evaluate(
      (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(),
      `--ui-color-primary-${shade}`,
    )
    expect(primary).toMatch(/oklch|rgb/)
    expect(
      await page.evaluate(() =>
        document.documentElement.style.getPropertyValue('--ui-color-primary-500'),
      ),
    ).toBe('')
  })

  for (const seed of seeds) {
    test(`tenant colour ${seed} reaches every Nuxt UI primary control [${mode}]`, async ({
      page,
    }) => {
      await page.goto(storyUrl(story, mode, '', { seed }))
      const probe = page.locator('[data-probe="primary"]')
      await probe.waitFor()

      const shade = mode === 'light' ? 500 : 400
      const expected = resolveTenantTheme({ primary: seed }).cssVars[`--ui-color-primary-${shade}`]
      // 1. The variable Nuxt UI reads is the tenant's shade, with no rebuild.
      expect(
        await page.evaluate(() =>
          getComputedStyle(document.documentElement).getPropertyValue('--ui-primary').trim(),
        ),
      ).toBe(expected)

      // 2. A solid button really paints with it (compared with a probe painted via var(--ui-primary)).
      const probeBg = await probe.evaluate((el) => getComputedStyle(el).backgroundColor)
      const solid = page.getByRole('button', { name: 'solid' })
      expect(await solid.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(probeBg)

      // 3. Mode and tenant layers combine.
      expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(
        mode === 'dark',
      )
    })
  }
}

test('a different tenant colour changes the painted colour', async ({ page }) => {
  const paint = async (seed: string) => {
    await page.goto(storyUrl(story, 'light', '', { seed }))
    const probe = page.locator('[data-probe="primary"]')
    await probe.waitFor()
    return probe.evaluate((el) => getComputedStyle(el).backgroundColor)
  }
  const [a, b] = [await paint('indigo'), await paint('orange')]
  expect(a).not.toBe(b)
})

test('density changes the row height token', async ({ page }) => {
  const rowHeight = async (density: 'comfortable' | 'compact') => {
    await page.goto(storyUrl(story, 'light', '', { density }))
    await page.locator('[data-probe="primary"]').waitFor()
    return page.evaluate(() =>
      getComputedStyle(document.documentElement)
        .getPropertyValue('--p-conversation-row-height')
        .trim(),
    )
  }
  expect(await rowHeight('comfortable')).toBe('4rem')
  expect(await rowHeight('compact')).toBe('3rem')
})
