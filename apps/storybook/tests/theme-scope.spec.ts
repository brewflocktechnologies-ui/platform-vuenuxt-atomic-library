import { expect, test, type Locator, type Page } from '@playwright/test'
import { runAxe } from './axe'
import { modes, storyUrl, type Mode } from './stories'

/**
 * PThemeProvider in a real browser: several tenants on one page, a dark scope in a light page, and overlays
 * that are drawn inside the scope they were opened from.
 */
const side = 'components-organisms-themeprovider--three-tenants-side-by-side'
const mixed = 'components-organisms-themeprovider--dark-scope-inside-light-page'
const dialog = 'components-organisms-themeprovider--dialog-inside-scope'

const scopes = ['northstar-scope', 'trailhead-scope', 'bloom-scope']
const scope = (page: Page, id: string) => page.locator(`[data-theme-scope="${id}"]`)

/** The colour the browser paints for `var(--ui-primary)` at this element. */
const primaryAt = (el: Locator) =>
  el.evaluate((node) => {
    const probe = document.createElement('i')
    probe.style.backgroundColor = 'var(--ui-primary)'
    node.appendChild(probe)
    const colour = getComputedStyle(probe).backgroundColor
    probe.remove()
    return colour
  })

const background = (el: Locator) => el.evaluate((n) => getComputedStyle(n).backgroundColor)

/** Relative luminance of a `rgb()` or `color()` string, from the browser's own conversion on a canvas. */
const luminance = (page: Page, colour: string) =>
  page.evaluate((c) => {
    const ctx = document.createElement('canvas').getContext('2d')!
    ctx.fillStyle = '#000'
    ctx.fillStyle = c
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data).map((v) => {
      const s = v / 255
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
  }, colour)

for (const mode of modes) {
  test(`three scopes on one page keep their own colours [${mode}]`, async ({ page }) => {
    await page.goto(storyUrl(side, mode))
    for (const id of scopes) await scope(page, id).waitFor()
    // Buttons fade between colours; read the final colour, not one part-way.
    await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important }' })

    const buttons = scopes.map((id) => scope(page, id).getByRole('button', { name: 'Send reply' }))
    const fills = await Promise.all(buttons.map(background))
    const primaries = await Promise.all(scopes.map((id) => primaryAt(scope(page, id))))
    const pagePrimary = await primaryAt(page.locator('body'))

    // Three different colours, none of them the page's.
    expect(new Set(fills).size).toBe(3)
    expect(new Set(primaries).size).toBe(3)
    expect(primaries).not.toContain(pagePrimary)
    // A solid button really paints with its own scope's primary colour.
    expect(fills).toEqual(primaries)

    // Changing one scope changes nothing else.
    await scope(page, 'bloom-scope').evaluate((el) =>
      el.style.setProperty('--ui-primary', 'rgb(1, 2, 3)'),
    )
    expect(await background(buttons[2]!)).toBe('rgb(1, 2, 3)')
    expect(await background(buttons[0]!)).toBe(fills[0])
    expect(await background(buttons[1]!)).toBe(fills[1])
    expect(await primaryAt(page.locator('body'))).toBe(pagePrimary)
  })

  test(`a scope has its own radius and font [${mode}]`, async ({ page }) => {
    await page.goto(storyUrl(side, mode))
    const fonts = await Promise.all(
      scopes.map((id) => scope(page, id).evaluate((el) => getComputedStyle(el).fontFamily)),
    )
    const radii = await Promise.all(
      scopes.map((id) =>
        scope(page, id)
          .getByRole('button', { name: 'Send reply' })
          .evaluate((el) => getComputedStyle(el).borderTopLeftRadius),
      ),
    )
    // Bloom sets a serif font and the largest radius; the others do not.
    expect(fonts[2]).toContain('Georgia')
    expect(fonts[0]).not.toContain('Georgia')
    expect(radii[2]).not.toBe(radii[0])
  })
}

test('a dark scope in a light page is dark inside and the page stays light', async ({ page }) => {
  await page.goto(storyUrl(mixed, 'light'))
  const dark = scope(page, 'dark-scope')
  const light = scope(page, 'light-scope')
  await dark.waitFor()
  expect(await dark.evaluate((el) => el.classList.contains('dark'))).toBe(true)
  expect(await luminance(page, await background(dark))).toBeLessThan(0.2)
  expect(await luminance(page, await background(light))).toBeGreaterThan(0.8)
  expect(await luminance(page, await background(page.locator('body')))).toBeGreaterThan(0.8)
  // The text inside the dark scope is light, and the text outside it is dark.
  const inside = await dark.locator('p').evaluate((el) => getComputedStyle(el).color)
  expect(await luminance(page, inside)).toBeGreaterThan(0.2)
  expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(false)
})

test('a light scope in a dark page is light inside and the page stays dark', async ({ page }) => {
  await page.goto(storyUrl(mixed, 'dark'))
  const light = scope(page, 'light-scope')
  await light.waitFor()
  expect(await luminance(page, await background(light))).toBeGreaterThan(0.8)
  expect(await luminance(page, await background(page.locator('body')))).toBeLessThan(0.2)
  expect(await luminance(page, await background(scope(page, 'dark-scope')))).toBeLessThan(0.2)
})

test('a dialog, a popover and a toast opened in a scope are drawn in that scope', async ({
  page,
}) => {
  await page.goto(storyUrl(dialog, 'light'))
  const root = scope(page, 'dialog-scope')
  await root.waitFor()
  const scopePrimary = await primaryAt(root)
  const pagePrimary = await primaryAt(page.locator('body'))
  expect(scopePrimary).not.toBe(pagePrimary)

  // Dialog
  await root.getByRole('button', { name: 'Open dialog' }).click()
  const modal = page.getByRole('dialog')
  await modal.waitFor()
  expect(await modal.evaluate((el) => !!el.closest('[data-theme-scope="dialog-scope"]'))).toBe(true)
  expect(await background(modal.getByRole('button', { name: 'Close conversation' }))).toBe(
    scopePrimary,
  )
  expect(await luminance(page, await background(modal))).toBeLessThan(0.2)
  await page.keyboard.press('Escape')
  await modal.waitFor({ state: 'hidden' })

  // Popover
  await root.getByRole('button', { name: 'Open popover' }).click()
  const popover = page.getByRole('button', { name: 'Assign to me' })
  await popover.waitFor()
  expect(await popover.evaluate((el) => !!el.closest('[data-theme-scope="dialog-scope"]'))).toBe(
    true,
  )
  expect(await background(popover)).toBe(scopePrimary)
  await page.keyboard.press('Escape')

  // Toast
  await root.getByRole('button', { name: 'Show toast' }).click()
  const toast = root.getByText('Reply sent', { exact: true })
  await toast.waitFor()
  expect(await toast.evaluate((el) => !!el.closest('[data-theme-scope="dialog-scope"]'))).toBe(true)
})

for (const mode of modes) {
  for (const id of [side, mixed]) {
    test(`text and controls inside every scope pass the contrast check [${id.split('--')[1]}, ${mode}]`, async ({
      page,
    }) => {
      await page.goto(storyUrl(id, mode as Mode))
      await page.locator('[data-theme-scope]').first().waitFor()
      await page.evaluate(() => document.fonts.ready)
      const results = await runAxe(
        page,
        (b) => b.withRules(['color-contrast']),
        '[data-theme-scope]',
      )
      const failing = results.violations.flatMap((v) => v.nodes.map((n) => n.html.slice(0, 120)))
      expect(failing, failing.join('\n')).toEqual([])
    })
  }
}
