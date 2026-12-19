import { cpSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { currentArtifact, origin } from './support/page'
import { get } from './support/http'
import { startServers, type Running } from './support/server'

/**
 * The app runs under a strict policy: scripts and styles only from itself or with the response's own nonce, no
 * inline event handlers, images and fonts from itself. A theme must not need more than that, and must not be
 * able to take more.
 */
let run: Running
let port: number

const PAYLOAD = '<script>window.__pwned = 1</script><img src=x onerror="window.__pwned = 2">'

test.beforeAll(async () => {
  run = await startServers({ csp: true })
  port = run.ports[0]!
  // A tenant whose name is markup. The name is not part of the revision, so the revision still verifies; the tenant id must match the folder.
  cpSync(join(run.themesDir, 'northstar'), join(run.themesDir, 'evil'), { recursive: true })
  const { revision } = JSON.parse(readFileSync(join(run.themesDir, 'evil', 'pointer.json'), 'utf8'))
  const file = join(run.themesDir, 'evil', 'revisions', `${revision}.json`)
  const artifact = JSON.parse(readFileSync(file, 'utf8'))
  writeFileSync(file, JSON.stringify({ ...artifact, tenantId: 'evil', name: PAYLOAD }))
})
test.afterAll(async () => {
  await run.stop()
})

/** Collects every policy violation the browser reports, from the first script that runs. */
async function watchViolations(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __violations: string[] }
    w.__violations = []
    document.addEventListener('securitypolicyviolation', (e) => {
      w.__violations.push(`${e.violatedDirective} ${e.blockedURI} ${e.sample}`)
    })
  })
  return () => page.evaluate(() => (window as unknown as { __violations: string[] }).__violations)
}

test('the policy header carries a fresh nonce on every response, and the same nonce is in the page', async () => {
  const seen = new Set<string>()
  for (let i = 0; i < 5; i++) {
    const r = await get(port, 'northstar.localhost', '/')
    const csp = String(r.headers['content-security-policy'])
    const nonce = /'nonce-([^']+)'/.exec(csp)?.[1]
    expect(nonce, csp).toBeTruthy()
    expect(csp).not.toContain('{nonce}')
    expect(nonce).toMatch(/^[A-Za-z0-9+/=_-]{16,}$/)
    seen.add(nonce!)
    // Every inline script and style in the page uses it.
    const tags = [...r.body.matchAll(/<(script|style)\b([^>]*)>/gi)].filter(
      (m) => !/\bsrc=/.test(m[2]!) && !/type="application\/json"/.test(m[2]!),
    )
    expect(tags.length).toBeGreaterThan(0)
    for (const m of tags) expect(m[2], m[0]).toContain(`nonce="${nonce}"`)
  }
  expect(seen.size).toBe(5)
})

for (const tenant of ['northstar', 'bloom', 'fontco'] as const) {
  test(`no policy violation on any page, with a dialog, a menu and a toast open: ${tenant}`, async ({
    browser,
  }) => {
    const context = await browser.newContext()
    const page = await context.newPage()
    const violations = await watchViolations(page)
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    for (const path of ['/', '/form', '/slow']) {
      await page.goto(`${origin(tenant, port)}${path}`)
      await page.waitForLoadState('networkidle')
    }
    await page.goto(`${origin(tenant, port)}/`)
    await page.waitForLoadState('networkidle')
    await page.getByTestId('open-dialog').click()
    await page.getByRole('dialog').waitFor()
    await page.keyboard.press('Escape')
    await page.getByTestId('open-menu').click()
    await page.getByTestId('menu-action').waitFor()
    await page.keyboard.press('Escape')
    await page.getByTestId('show-toast').click()
    await page.getByText('Reply sent', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Switch theme' }).click()
    await page.waitForTimeout(300)
    expect(await violations()).toEqual([])
    expect(errors).toEqual([])
    await context.close()
  })
}

test("the tenant's logo and font load under img-src and font-src 'self'", async ({ browser }) => {
  const context = await browser.newContext()
  const page = await context.newPage()
  const violations = await watchViolations(page)
  await page.goto(`${origin('northstar', port)}/`)
  await page.waitForLoadState('networkidle')
  const logo = page.locator('img').first()
  expect(await logo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  expect(await violations()).toEqual([])

  const font = await context.newPage()
  await font.goto(`${origin('fontco', port)}/`)
  await font.waitForLoadState('networkidle')
  expect(
    await font.evaluate(async () => {
      await document.fonts.ready
      return [...document.fonts].some((f) => f.status === 'loaded')
    }),
  ).toBe(true)
  await context.close()
})

test('a tenant name that is markup is shown as text and never runs', async ({ browser }) => {
  const artifact = currentArtifact(run.themesDir, 'evil')
  expect(artifact.name).toBe(PAYLOAD)

  const r = await get(port, 'evil.localhost', '/')
  expect(r.status).toBe(200)
  // The raw payload never appears as markup, in any form.
  expect(r.body).not.toContain('<script>window.__pwned')
  expect(r.body).not.toContain('onerror="window.__pwned')

  const context = await browser.newContext()
  const page = await context.newPage()
  const violations = await watchViolations(page)
  await page.goto(`${origin('evil', port)}/`)
  await page.waitForLoadState('networkidle')
  expect(await page.getByTestId('name').textContent()).toBe(PAYLOAD)
  expect(
    await page.evaluate(() => (window as unknown as { __pwned?: number }).__pwned),
  ).toBeUndefined()
  expect(await page.locator('h1[data-testid=name] script, h1[data-testid=name] img').count()).toBe(
    0,
  )
  expect(await violations()).toEqual([])
  await context.close()
})

test('stored files are served with a sandbox policy and cannot be used to run script', async () => {
  const artifact = currentArtifact(run.themesDir, 'northstar')
  const logo = artifact.assets.find((a) => a.kind === 'logo')!
  const css = await get(port, 'northstar.localhost', `/_theme/northstar/${artifact.revision}.css`)
  expect(css.status).toBe(200)
  expect(String(css.headers['content-type'])).toContain('text/css')
  expect(String(css.headers['x-content-type-options'])).toBe('nosniff')
  expect(String(css.headers['cache-control'])).toContain('immutable')
  expect(css.body).not.toMatch(/<\/?(script|style)/i)
  expect(css.body).not.toMatch(/@import|javascript:|expression\(/i)

  const file = await get(
    port,
    'northstar.localhost',
    `/_theme/northstar/${artifact.revision}/${logo.path.split('/').pop()}`,
  )
  expect(file.status).toBe(200)
  expect(String(file.headers['content-security-policy'])).toContain('sandbox')
  expect(String(file.headers['x-content-type-options'])).toBe('nosniff')
})

test('paths that try to leave a tenant folder, or reach another tenant, are refused', async () => {
  const artifact = currentArtifact(run.themesDir, 'northstar')
  const other = currentArtifact(run.themesDir, 'trailhead')
  const attempts = [
    `/_theme/northstar/${artifact.revision}/../../trailhead/pointer.json`,
    `/_theme/northstar/..%2F..%2Ftrailhead%2Fpointer.json`,
    `/_theme/northstar/${artifact.revision}/%2e%2e/%2e%2e/trailhead/pointer.json`,
    `/_theme/..%2Fnorthstar/${artifact.revision}.css`,
    `/_theme/northstar/${other.revision}.css`,
    `/_theme/trailhead/${artifact.revision}.css`,
    `/_theme/northstar/not-a-revision.css`,
    `/_theme/northstar/${artifact.revision}/%00.png`,
  ]
  for (const path of attempts) {
    const r = await get(port, 'northstar.localhost', path)
    expect([400, 404], path).toContain(r.status)
    expect(r.body, path).not.toContain('"revision"')
    expect(String(r.headers['cache-control']), path).not.toContain('immutable')
  }
})
