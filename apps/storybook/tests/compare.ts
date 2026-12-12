import type { Page } from '@playwright/test'
import pixelmatch from 'pixelmatch'
import { PNG } from 'pngjs'
import { storyUrl, type Mode } from './stories'

export type Side = 'kit' | 'ref'
export type State = 'hover' | 'focus'

/** Frozen animation and transitions, so a spinner or fade cannot differ by timing. */
const FREEZE =
  '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}'

export interface Capture {
  images: Map<string, Buffer>
  html: Map<string, string>
}

/** Waits until the story markup has stopped changing (icons and async parts have rendered). */
async function stable(page: Page, selector: string, quietMs = 200, maxMs = 5000) {
  const start = Date.now()
  let last = ''
  let since = Date.now()
  for (;;) {
    const now = await page.locator(selector).innerHTML()
    if (now !== last) {
      last = now
      since = Date.now()
    } else if (Date.now() - since >= quietMs) return
    if (Date.now() - start > maxMs) return
    await page.waitForTimeout(50)
  }
}

async function applyState(page: Page, cell: ReturnType<Page['locator']>, state: State) {
  if (state === 'hover') {
    await cell.hover()
  } else {
    await cell.evaluate((node) => {
      const target = node.querySelector<HTMLElement>('button, a, input, textarea, select')
      target?.focus({ focusVisible: true } as FocusOptions)
    })
  }
}

/**
 * Loads a parity story showing only one side and screenshots every case (and every interaction state).
 * Each side is captured in its own page load, so both are drawn at the same position on the page.
 */
export async function capture(page: Page, id: string, mode: Mode, side: Side): Promise<Capture> {
  await page.goto(storyUrl(id, mode, `&parity-side=${side}`))
  const grid = page.locator('[data-parity-grid]')
  await grid.waitFor()
  await page.addStyleTag({ content: FREEZE })
  await page.evaluate(() => document.fonts.ready)
  await stable(page, '[data-parity-grid]')

  const states = ((await grid.getAttribute('data-states')) ?? '')
    .split(',')
    .filter(Boolean) as State[]
  const cases = page.locator('[data-case]')
  const images = new Map<string, Buffer>()
  const html = new Map<string, string>()

  for (let i = 0; i < (await cases.count()); i++) {
    const c = cases.nth(i)
    const name = (await c.getAttribute('data-case')) ?? String(i)
    const cell = c.locator('[data-parity]')
    html.set(name, await cell.innerHTML())
    images.set(name, await cell.screenshot({ animations: 'disabled', caret: 'hide' }))
    for (const state of states) {
      await applyState(page, cell, state)
      images.set(
        `${name} (${state})`,
        await cell.screenshot({ animations: 'disabled', caret: 'hide' }),
      )
      await page.mouse.move(0, 0)
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
    }
  }
  return { images, html }
}

/** Zero tolerance: every image must be byte-identical. Returns one message per difference. */
export function diffCaptures(kit: Capture, ref: Capture): string[] {
  const failures: string[] = []
  for (const [name, a] of kit.images) {
    const b = ref.images.get(name)
    if (!b) {
      failures.push(`${name}: missing on the reference side`)
      continue
    }
    if (a.equals(b)) continue
    const pa = PNG.sync.read(a)
    const pb = PNG.sync.read(b)
    const dom = kit.html.get(name) === ref.html.get(name) ? '' : ' (DOM differs)'
    if (pa.width !== pb.width || pa.height !== pb.height) {
      failures.push(
        `${name}: size differs, kit ${pa.width}x${pa.height}, reference ${pb.width}x${pb.height}${dom}`,
      )
    } else {
      const n = pixelmatch(pa.data, pb.data, undefined, pa.width, pa.height, {
        threshold: 0,
        includeAA: true,
      })
      failures.push(`${name}: ${n} pixels differ${dom}`)
    }
  }
  for (const name of ref.images.keys())
    if (!kit.images.has(name)) failures.push(`${name}: missing on the kit side`)
  return failures
}
