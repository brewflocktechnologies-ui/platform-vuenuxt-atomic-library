import { expect, test } from '@playwright/test'
import { storyUrl } from './stories'

/**
 * How fast a page changes theme. A page of about 100 controls in a scoped provider changes its mode 200 times and
 * its whole theme 200 times; each time is measured from the change to the paint after it (two frames, about 33 ms
 * of waiting at 60 Hz). The 95th percentile must stay under 100 ms. This is a lab number on a CI machine: it guards
 * against regressions and does not say what people see in the field (see docs/observability.md).
 */
const RUNS = 200
const P95_LIMIT_MS = 100

for (const kind of ['mode', 'theme'] as const) {
  test(`switching ${kind}: p95 of ${RUNS} switches is at most ${P95_LIMIT_MS} ms`, async ({
    page,
  }) => {
    await page.goto(storyUrl('foundations-theme-switch--switching', 'light'))
    await page.locator('[data-switch-page]').waitFor()
    await page.evaluate(() => document.fonts.ready)
    const times = await page.evaluate(
      async ({ kind, runs }) => {
        const api = (window as unknown as { __themeSwitch: Record<string, () => Promise<number>> })
          .__themeSwitch
        for (let i = 0; i < 10; i++) await api[kind]!() // warm up
        const out: number[] = []
        for (let i = 0; i < runs; i++) out.push(await api[kind]!())
        return out
      },
      { kind, runs: RUNS },
    )
    const sorted = [...times].sort((a, b) => a - b)
    const p95 = sorted[Math.ceil(sorted.length * 0.95) - 1]!
    const median = sorted[Math.floor(sorted.length / 2)]!
    console.log(`switch ${kind}: median ${median.toFixed(1)} ms, p95 ${p95.toFixed(1)} ms`)
    expect(times).toHaveLength(RUNS)
    expect(p95, `p95 ${p95.toFixed(1)} ms`).toBeLessThanOrEqual(P95_LIMIT_MS)
  })
}

test('the page really changes when the theme switches', async ({ page }) => {
  await page.goto(storyUrl('foundations-theme-switch--switching', 'light'))
  await page.locator('[data-switch-page]').waitFor()
  const colour = () =>
    page.evaluate(() => {
      const probe = document.createElement('i')
      probe.style.backgroundColor = 'var(--ui-primary)'
      document.querySelector('[data-switch-page]')!.appendChild(probe)
      const c = getComputedStyle(probe).backgroundColor
      probe.remove()
      return c
    })
  const before = await colour()
  await page.evaluate(() =>
    (
      window as unknown as { __themeSwitch: { theme: () => Promise<number> } }
    ).__themeSwitch.theme(),
  )
  expect(await colour()).not.toBe(before)
})
