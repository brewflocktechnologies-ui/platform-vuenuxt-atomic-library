import { expect, test } from '@playwright/test'
import {
  background,
  currentArtifact,
  luminance,
  origin,
  primaryAt,
  primaryColour,
  setMode,
  stopTransitions,
} from './support/page'
import { get } from './support/http'
import { startServers, type Running } from './support/server'

/** The theme as a person sees it: first paint, hydration, mode, overlays and fonts, in a real browser. */
let run: Running
let port: number

test.beforeAll(async () => {
  run = await startServers()
  port = run.ports[0]!
})
test.afterAll(async () => {
  await run.stop()
})

const tenants = ['northstar', 'trailhead', 'bloom'] as const
const modes = ['light', 'dark'] as const

for (const tenant of tenants) {
  for (const mode of modes) {
    test(`no flash: with JavaScript off the first response already has ${tenant}'s colours [${mode}]`, async ({
      browser,
    }) => {
      const context = await browser.newContext({ javaScriptEnabled: false })
      await setMode(context, tenant, port, mode)
      const page = await context.newPage()
      await page.goto(`${origin(tenant, port)}/`)
      const send = page.getByTestId('send')
      const expected = await primaryColour(page, currentArtifact(run.themesDir, tenant), mode)
      expect(await background(send)).toBe(expected)
      // The page is already in its mode, and the baseline green is not what paints.
      expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(
        mode === 'dark',
      )
      await context.close()
    })
  }
}

test('mode on first paint: a dark cookie gives a dark page with JavaScript off', async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  await setMode(context, 'bloom', port, 'dark')
  const page = await context.newPage()
  await page.goto(`${origin('bloom', port)}/`)
  expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(true)
  expect(await luminance(page, await background(page.locator('body')))).toBeLessThan(0.2)
  await context.close()
})

test('the stylesheet is in the head and loads before the first paint', async ({ page }) => {
  await page.goto(`${origin('northstar', port)}/`)
  await page.waitForLoadState('load')
  const result = await page.evaluate(() => {
    const link = document.querySelector(
      'head link[rel="stylesheet"][href^="/_theme/"]',
    ) as HTMLLinkElement | null
    const fcp = performance.getEntriesByName('first-contentful-paint')[0]
    const res = performance
      .getEntriesByType('resource')
      .find((r) => r.name.includes('/_theme/northstar/') && r.name.endsWith('.css'))
    return {
      inHead: !!link,
      integrity: link?.integrity ?? '',
      fcp: fcp?.startTime ?? null,
      cssEnd: res?.responseEnd ?? null,
    }
  })
  expect(result.inHead).toBe(true)
  expect(result.integrity).toMatch(/^sha256-/)
  if (result.fcp !== null && result.cssEnd !== null)
    expect(result.cssEnd).toBeLessThanOrEqual(result.fcp)
})

for (const tenant of tenants) {
  for (const mode of modes) {
    test(`no hydration message on any page: ${tenant} [${mode}]`, async ({ browser }) => {
      const context = await browser.newContext()
      await setMode(context, tenant, port, mode)
      const page = await context.newPage()
      const messages: string[] = []
      page.on('console', (m) => messages.push(`${m.type()}: ${m.text()}`))
      page.on('pageerror', (e) => messages.push(`pageerror: ${e.message}`))
      for (const path of ['/', '/form', '/slow']) {
        await page.goto(`${origin(tenant, port)}${path}`)
        await page.waitForLoadState('networkidle')
        // The page really became interactive, so hydration did run.
        await expect(page.getByTestId('send').or(page.getByTestId('save'))).toBeVisible()
      }
      const bad = messages.filter((m) => /hydrat|mismatch/i.test(m))
      expect(bad, bad.join('\n')).toEqual([])
      await context.close()
    })
  }
}

test('mode change updates the cookie and the class, and survives a reload', async ({ browser }) => {
  const context = await browser.newContext()
  const page = await context.newPage()
  await page.goto(`${origin('trailhead', port)}/`)
  // Wait until the app is interactive: before that the button does nothing.
  await page.waitForLoadState('networkidle')
  expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(false)

  await page.getByRole('button', { name: 'Switch theme' }).click()
  await expect
    .poll(() => page.evaluate(() => document.documentElement.classList.contains('dark')))
    .toBe(true)
  const modeCookie = async () =>
    (await context.cookies(origin('trailhead', port))).find((c) => c.name === 'p-mode')?.value
  await expect.poll(modeCookie).toBe('dark')

  // The next response is already dark, before any script runs.
  const html = (await get(port, 'trailhead.localhost', '/', { cookie: 'p-mode=dark' })).body
  expect(html).toMatch(/<html[^>]*class="dark"/)
  await page.reload()
  await page.waitForLoadState('networkidle')
  expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(true)
  expect(
    await page.getByRole('button', { name: 'Switch theme' }).getAttribute('aria-pressed'),
  ).toBe('true')

  await page.getByRole('button', { name: 'Switch theme' }).click()
  await expect.poll(modeCookie).toBe('light')
  await context.close()
})

for (const mode of modes) {
  test(`a dialog, a menu and a toast show the tenant's colour [${mode}]`, async ({ browser }) => {
    const context = await browser.newContext()
    await setMode(context, 'bloom', port, mode)
    const page = await context.newPage()
    await page.goto(`${origin('bloom', port)}/`)
    await page.waitForLoadState('networkidle')
    await stopTransitions(page)
    const expected = await primaryColour(page, currentArtifact(run.themesDir, 'bloom'), mode)
    expect(await background(page.getByTestId('send'))).toBe(expected)

    await page.getByTestId('open-dialog').click()
    const dialog = page.getByRole('dialog')
    await dialog.waitFor()
    await stopTransitions(page)
    expect(await background(dialog.getByTestId('dialog-action'))).toBe(expected)
    expect(await primaryAt(dialog)).toBe(expected)
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })

    await page.getByTestId('open-menu').click()
    const action = page.getByTestId('menu-action')
    await action.waitFor()
    await stopTransitions(page)
    expect(await background(action)).toBe(expected)
    await page.keyboard.press('Escape')

    await page.getByTestId('show-toast').click()
    const toast = page.getByText('Reply sent', { exact: true })
    await toast.waitFor()
    expect(await primaryAt(toast)).toBe(expected)
    await context.close()
  })
}

test('the tenant font loads from a hashed address, the fallback has metric overrides, and the layout does not jump', async ({
  browser,
}) => {
  const context = await browser.newContext()
  const page = await context.newPage()
  const artifact = currentArtifact(run.themesDir, 'fontco')
  const stored = artifact.fonts![0]!.asset
  const fontResponses: Array<{ url: string; status: number; type: string }> = []
  page.on('response', (r) => {
    if (r.url().endsWith('.woff2'))
      fontResponses.push({
        url: r.url(),
        status: r.status(),
        type: r.headers()['content-type'] ?? '',
      })
  })
  await page.addInitScript(() => {
    ;(window as unknown as { __cls: number }).__cls = 0
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as unknown as Array<{
        value: number
        hadRecentInput: boolean
      }>)
        if (!e.hadRecentInput) (window as unknown as { __cls: number }).__cls += e.value
    }).observe({ type: 'layout-shift', buffered: true })
  })
  await page.goto(`${origin('fontco', port)}/`)
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => document.fonts.ready)

  expect(fontResponses.length).toBeGreaterThan(0)
  expect(fontResponses[0]).toMatchObject({ status: 200, type: 'font/woff2' })
  expect(fontResponses[0]!.url).toContain(`/_theme/fontco/${artifact.revision}/${stored}`)
  // The one font is also preloaded, from the same address.
  const preload = await page.locator('head link[rel="preload"][as="font"]').getAttribute('href')
  expect(preload).toBe(`/_theme/fontco/${artifact.revision}/${stored}`)

  const css = (await get(port, 'fontco.localhost', `/_theme/fontco/${artifact.revision}.css`)).body
  expect(css).toContain('font-display: swap')
  expect(css).toMatch(
    /@font-face \{\s*font-family: "Brand Sans Fallback";[\s\S]*?size-adjust: [\d.]+%;[\s\S]*?ascent-override: [\d.]+%;[\s\S]*?descent-override: [\d.]+%;/,
  )
  expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily)).toContain(
    'Brand Sans',
  )

  const shift = await page.evaluate(() => (window as unknown as { __cls: number }).__cls)
  expect(shift).toBeLessThan(0.1)
  await context.close()
})

test('the tenant logo loads from its own hashed address', async ({ page }) => {
  await page.goto(`${origin('northstar', port)}/`)
  const img = page.locator('header img')
  await expect(img).toBeVisible()
  expect(await img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(
    true,
  )
  const artifact = currentArtifact(run.themesDir, 'northstar')
  const logo = artifact.assets.find((a) => a.kind === 'logo')!
  expect(await img.getAttribute('src')).toBe(`/_theme/northstar/${artifact.revision}/${logo.path}`)
})

test('web vitals: a themed page reports LCP and CLS with a hashed tenant and no tenant text', async ({
  browser,
}) => {
  const context = await browser.newContext()
  const page = await context.newPage()
  await page.goto(`${origin('northstar', port)}/?q=secret`, { waitUntil: 'networkidle' })
  await page.getByTestId('send').click()
  // Leaving the page makes the browser report the metrics that wait for it.
  await page.goto('about:blank')
  const { hashTenant } = await import('@brewflocktechnologies-ui/theme-engine')
  const mine = hashTenant('northstar', 'fixture-salt')
  await expect
    .poll(() => run.vitals().some((v) => v.tenant === mine && v.metric === 'LCP'), {
      timeout: 15_000,
    })
    .toBe(true)
  // Earlier tests in this file also leave pages (other tenants, other routes), so every report is checked.
  for (const r of run.vitals()) {
    expect(Object.keys(r).sort()).toEqual(
      expect.arrayContaining([
        'device',
        'metric',
        'rating',
        'revision',
        'route',
        'tenant',
        'value',
      ]),
    )
    expect(r.tenant).toMatch(/^[0-9a-f]{12}$/)
    expect(['/', '/form']).toContain(r.route)
    if (r.tenant === mine)
      expect(r.revision).toBe(currentArtifact(run.themesDir, 'northstar').revision)
    const text = JSON.stringify(r)
    for (const forbidden of [
      'northstar',
      'trailhead',
      'bloom',
      'localhost',
      'http',
      '#',
      '@',
      '?',
      'secret',
    ])
      expect(text).not.toContain(forbidden)
  }
  await context.close()
})

test('web vitals: the baseline page has no tenant, so nothing is reported for it', async ({
  browser,
}) => {
  const before = run.vitals().length
  const context = await browser.newContext()
  const page = await context.newPage()
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' })
  await page.goto('about:blank')
  await page.waitForTimeout(1500)
  expect(run.vitals().length).toBe(before)
  await context.close()
})
