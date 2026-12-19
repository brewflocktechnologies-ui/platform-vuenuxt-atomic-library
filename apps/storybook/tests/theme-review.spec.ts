import { expect, test, type Page } from '@playwright/test'
import { storyUrl } from './stories'

/**
 * The theme review screen (Step 09) with the keyboard alone: read the report, approve the confident suggestions
 * together, decide the ones that need a person one by one, and approve the candidate. No pointer event may
 * happen. Axe runs on this story with every other story (a11y.spec.ts).
 */
const id = 'patterns-theme-review--review'

async function open(page: Page) {
  await page.addInitScript(() => {
    ;(window as unknown as { __pointer: number }).__pointer = 0
    for (const type of ['pointerdown', 'mousedown', 'click'])
      window.addEventListener(
        type,
        (e) => {
          if (e.isTrusted && (e as MouseEvent).detail > 0)
            (window as unknown as { __pointer: number }).__pointer += 1
        },
        true,
      )
  })
  await page.goto(storyUrl(id, 'light'))
  await page.locator('[data-theme-review]').waitFor()
}

const focusedLabel = (page: Page) =>
  page.evaluate(() => {
    const e = document.activeElement as HTMLElement
    return (e.getAttribute('aria-label') ?? e.innerText ?? '').trim().replace(/\s+/g, ' ')
  })

/** Tabs forward until the focused control has this name. Every stop must show focus. */
async function tabTo(page: Page, name: RegExp, max = 120): Promise<string> {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab')
    const visible = await page.evaluate(() => document.activeElement?.matches(':focus-visible'))
    expect(visible, 'no visible focus').toBe(true)
    const label = await focusedLabel(page)
    if (name.test(label)) return label
  }
  throw new Error(`Never reached ${name}`)
}

test('the report comes first, and the candidate cannot be approved yet', async ({ page }) => {
  await open(page)
  const order = await page.locator('[data-theme-review] h3').allInnerTexts()
  expect(order.slice(0, 3)).toEqual(['Validation report', 'Suggested mappings', 'Preview'])
  await expect(page.getByRole('button', { name: 'Approve candidate' })).toBeDisabled()
  await expect(page.getByText(/suggestions still need a decision/)).toBeVisible()
  await expect(page.getByText('The checks passed.')).toBeVisible()
})

test('every status has text as well as an icon', async ({ page }) => {
  await open(page)
  const badges = page.locator('[data-theme-review] table [data-slot="base"]')
  const count = await badges.count()
  expect(count).toBeGreaterThan(10)
  for (let i = 0; i < count; i++) expect((await badges.nth(i).innerText()).trim()).not.toBe('')
})

test('the whole review works with the keyboard alone', async ({ page }) => {
  await open(page)

  // Approve the confident suggestions together. The ones that need a person are left.
  await tabTo(page, /^Approve confident suggestions/)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Approve candidate' })).toBeDisabled()
  // The targets that still need a decision, in table order.
  const targets = await page.evaluate(() =>
    [...document.querySelectorAll('[data-theme-review] tbody tr')]
      .filter((tr) => /Not decided/.test((tr as HTMLElement).innerText))
      .map((tr) =>
        (tr.querySelector('button[aria-label^="Approve mapping to"]') as HTMLElement)
          .getAttribute('aria-label')!
          .replace('Approve mapping to ', ''),
      ),
  )
  expect(targets.length).toBeGreaterThan(0)

  // Decide each one by itself with the keyboard: approve the first, reject the rest.
  for (const [i, target] of targets.entries()) {
    await tabTo(
      page,
      new RegExp(
        `^${i === 0 ? 'Approve' : 'Reject'} mapping to ${target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
      ),
    )
    await page.keyboard.press('Enter')
  }
  await expect(page.getByText('Not decided')).toHaveCount(0)

  // Now the candidate can be approved, with the keyboard.
  const approve = page.getByRole('button', { name: 'Approve candidate' })
  await expect(approve).toBeEnabled()
  await approve.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-review-outcome]')).toContainText(
    'You approved this candidate. Nothing was saved.',
  )
  expect(await page.evaluate(() => (window as unknown as { __pointer: number }).__pointer)).toBe(0)
})

test('asking for changes is always possible', async ({ page }) => {
  await open(page)
  const changes = page.getByRole('button', { name: 'Request changes' })
  await changes.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-review-outcome]')).toContainText('You asked for changes')
})

test('announces each decision', async ({ page }) => {
  await open(page)
  await tabTo(page, /^Reject mapping to/)
  await page.keyboard.press('Enter')
  await expect(page.locator('[aria-live="polite"]').filter({ hasText: /rejected/ })).toHaveCount(1)
})
