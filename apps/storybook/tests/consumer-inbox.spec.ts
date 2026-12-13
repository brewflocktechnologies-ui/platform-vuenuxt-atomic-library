import { expect, test, type Page } from '@playwright/test'
import { runAxe } from './axe'

/**
 * The inbox built only from kit components (scripts/consumer-app/src/InboxDemo.vue), from the PACKED packages
 * (scripts/pack-consumer.mjs sets CONSUMER_URL), driven with the keyboard alone: the "keyboard first"
 * principle. The five core tasks:
 *   1. open a conversation   2. reply   3. take over from the AI   4. add a private note   5. hand back
 * Every Tab stop must show a visible focus, and no pointer event may happen.
 */
const url = process.env.CONSUMER_URL
test.skip(!url, 'CONSUMER_URL is not set; run scripts/pack-consumer.mjs')

interface Focus {
  tag: string
  role: string | null
  label: string | null
  text: string
  pressed: string | null
  focusVisible: boolean
}

const focused = (page: Page): Promise<Focus> =>
  page.evaluate(() => {
    const e = document.activeElement as HTMLElement
    return {
      tag: e.tagName.toLowerCase(),
      role: e.getAttribute('role'),
      label: e.getAttribute('aria-label'),
      text: (e.innerText ?? '').trim().replace(/\s+/g, ' ').slice(0, 80),
      pressed: e.getAttribute('aria-pressed'),
      focusVisible: e.matches(':focus-visible'),
    }
  })

/** Presses Tab (or Shift+Tab) until the focused element matches. Each stop must show a focus ring. */
async function tabTo(
  page: Page,
  match: (f: Focus) => boolean,
  { back = false, max = 80 } = {},
): Promise<Focus> {
  const seen: string[] = []
  for (let i = 0; i < max; i++) {
    await page.keyboard.press(back ? 'Shift+Tab' : 'Tab')
    const f = await focused(page)
    if (f.tag !== 'body')
      expect(f.focusVisible, `no visible focus on ${f.tag} "${f.text || f.label}"`).toBe(true)
    if (match(f)) return f
    seen.push(`${f.tag}:${f.label ?? f.text}`)
  }
  throw new Error(`Never reached the control. Visited: ${seen.join(' | ')}`)
}

const named = (text: string) => (f: Focus) =>
  f.tag === 'button' && (f.text.includes(text) || f.label === text)

test('the five core tasks work with the keyboard alone', async ({ page }) => {
  await page.addInitScript(() => {
    ;(window as unknown as { __pointer: number }).__pointer = 0
    for (const type of ['pointerdown', 'mousedown'])
      window.addEventListener(
        type,
        () => ((window as unknown as { __pointer: number }).__pointer += 1),
        true,
      )
  })
  await page.goto(url!)
  await page.getByRole('listbox').waitFor()
  const thread = page.getByRole('log')

  // 1. Open a conversation from the list.
  await page.keyboard.press('Alt+1')
  expect((await focused(page)).label).toBe('Conversation list')
  await tabTo(page, (f) => f.role === 'listbox')
  await page.keyboard.press('Enter')
  await expect(
    page
      .getByRole('region', { name: 'Conversation', exact: true })
      .getByRole('heading', { name: 'Ada Lovelace' }),
  ).toBeVisible()
  await expect(thread).toContainText('I was charged twice for order 1042')

  // 3. Take over from the AI (the AI has the conversation, so the composer offers it).
  await page.keyboard.press('Alt+2')
  expect((await focused(page)).label).toBe('Conversation')
  await tabTo(page, named('Take over'))
  await page.keyboard.press('Enter')
  await expect(thread).toContainText('You took over this conversation')

  // 2. Reply.
  await tabTo(page, (f) => f.role === 'combobox')
  await page.keyboard.type('I have refunded the second charge.')
  await page.keyboard.press('Enter')
  await expect(thread).toContainText('I have refunded the second charge.')
  await expect(thread).toContainText('Sent')

  // 4. Add a private note: switch to note mode with the keyboard, then write it.
  await tabTo(
    page,
    (f) => f.tag === 'button' && f.text.includes('Private note') && f.pressed === 'false',
    { back: true },
  )
  await page.keyboard.press('Enter')
  await expect(page.getByText('Only your team can see this note.')).toBeVisible()
  await tabTo(page, (f) => f.role === 'combobox')
  expect((await focused(page)).label).toBe('Private note')
  await page.keyboard.type('VIP customer, be generous.')
  await page.keyboard.press('Enter')
  await expect(thread.locator('[data-author="note"]')).toContainText('VIP customer, be generous.')
  await expect(thread.locator('[data-author="note"]')).toContainText('Private note')

  // 5. Hand back to the AI, with an instruction.
  await page.keyboard.press('Alt+2')
  await tabTo(page, named('Hand back to AI'))
  await page.keyboard.press('Enter')
  expect((await focused(page)).tag).toBe('textarea')
  await page.keyboard.type('Ask for the order number first')
  await tabTo(page, named('Hand back with this instruction'))
  await page.keyboard.press('Enter')
  await expect(thread).toContainText('Handed back to AI: Ask for the order number first')
  await expect(page.getByText('AI is handling this conversation.')).toBeVisible()

  // The command palette and the shortcut sheet open from the keyboard too.
  await page.keyboard.press('Control+k')
  await expect(page.getByRole('dialog', { name: 'Command palette' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await page.keyboard.press('?')
  const sheet = page.getByRole('dialog', { name: 'Keyboard shortcuts' })
  await expect(sheet).toBeVisible()
  await expect(sheet).toContainText('Next conversation')
  await expect(sheet).toContainText('Go to the contact details')
  await page.keyboard.press('Escape')

  // No pointer was used, and the screen has no serious accessibility problem.
  expect(await page.evaluate(() => (window as unknown as { __pointer: number }).__pointer)).toBe(0)
  const axe = await runAxe(
    page,
    (b) =>
      b.withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).disableRules(['color-contrast']),
    '#app',
  )
  const blocking = axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  expect(blocking.map((v) => `${v.id}: ${v.help}`)).toEqual([])
})

test('the skip link jumps to the main area', async ({ page }) => {
  await page.goto(url!)
  await page.getByRole('listbox').waitFor()
  await page.keyboard.press('Tab')
  const link = page.getByRole('link', { name: 'Skip to main content' })
  await expect(link).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#main-content')).toBeFocused()
})

test('j and k open the next and the previous conversation', async ({ page }) => {
  await page.goto(url!)
  await page.getByRole('listbox').waitFor()
  await page.keyboard.press('j')
  await expect(
    page
      .getByRole('region', { name: 'Conversation', exact: true })
      .getByRole('heading', { name: 'Grace Hopper' }),
  ).toBeVisible()
  await page.keyboard.press('k')
  await expect(
    page
      .getByRole('region', { name: 'Conversation', exact: true })
      .getByRole('heading', { name: 'Ada Lovelace' }),
  ).toBeVisible()
})
