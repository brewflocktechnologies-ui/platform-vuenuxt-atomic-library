import type { Locator, Page } from '@playwright/test'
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

/**
 * A screenshot taken once the element has stopped changing: two in a row must be identical. Under load a
 * frame can be captured before icons or fonts have been painted, which would be a false difference.
 */
async function settledShot(cell: Locator): Promise<Buffer> {
  let last = await cell.screenshot({ animations: 'disabled', caret: 'hide' })
  for (let i = 0; i < 6; i++) {
    await cell.page().waitForTimeout(60)
    const next = await cell.screenshot({ animations: 'disabled', caret: 'hide' })
    if (next.equals(last)) return next
    last = next
  }
  return last
}

async function applyState(page: Page, cell: Locator, state: State) {
  if (state === 'hover') {
    await cell.hover()
  } else {
    await cell.evaluate((node) => {
      const target = node.querySelector<HTMLElement>('button, a, input, textarea, select')
      target?.focus({ focusVisible: true } as FocusOptions)
    })
  }
}

const warmedUp = new WeakSet<Page>()

/**
 * The first page load in a fresh browser page rasterises anti-aliased edges (for example rounded corners)
 * very slightly differently from every later load, even for identical markup (measured: one side of a
 * pair differed from itself by 1/255 on a few edge pixels). Load once and discard it, so both sides are
 * captured under the same conditions.
 */
async function warmUp(page: Page, id: string, mode: Mode, side: Side) {
  if (warmedUp.has(page)) return
  warmedUp.add(page)
  await page.goto(storyUrl(id, mode, `&parity-side=${side}`))
  await page.locator('[data-parity-grid]').waitFor()
  await stable(page, '[data-parity-grid]')
}

/**
 * Loads a parity story showing only one side and screenshots every case (and every interaction state).
 * Each side is captured in its own page load, so both are drawn at the same position on the page.
 */
export async function capture(page: Page, id: string, mode: Mode, side: Side): Promise<Capture> {
  await warmUp(page, id, mode, side)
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
    images.set(name, await settledShot(cell))
    for (const state of states) {
      await applyState(page, cell, state)
      images.set(`${name} (${state})`, await settledShot(cell))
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

/**
 * Chromium does not always rasterise identical markup identically from one page load to the next: a few
 * anti-aliased edge pixels (icons, rounded corners) can differ by 1/255 between two loads of the very same
 * side. So one pair of loads is not proof of a difference. A case passes when some capture of the kit is
 * byte-identical to some capture of the reference. A real difference in rendering never matches in any load,
 * so the gate stays at zero tolerance.
 */
export function diffCaptureSets(kits: Capture[], refs: Capture[]): string[] {
  const failures: string[] = []
  const names = new Set([
    ...kits.flatMap((c) => [...c.images.keys()]),
    ...refs.flatMap((c) => [...c.images.keys()]),
  ])
  for (const name of names) {
    const a = kits.map((c) => c.images.get(name))
    const b = refs.map((c) => c.images.get(name))
    const match = a.some((x) => x && b.some((y) => y && x.equals(y)))
    if (match) continue
    const lastKit = kits[kits.length - 1] as Capture
    const lastRef = refs[refs.length - 1] as Capture
    failures.push(...diffCaptures(lastKit, lastRef).filter((f) => f.startsWith(`${name}:`)))
  }
  return failures
}

/** Captures both sides, again if needed (up to `attempts` times), and returns what still differs. */
export async function comparePair(
  page: Page,
  id: string,
  mode: Mode,
  attempts = 4,
): Promise<{ failures: string[]; captured: number }> {
  const kits: Capture[] = []
  const refs: Capture[] = []
  let failures: string[] = []
  for (let i = 0; i < attempts; i++) {
    kits.push(await capture(page, id, mode, 'kit'))
    refs.push(await capture(page, id, mode, 'ref'))
    failures = diffCaptureSets(kits, refs)
    if (failures.length === 0) break
  }
  return { failures, captured: kits[0]?.images.size ?? 0 }
}
