import { expect, test } from '@playwright/test'
import {
  sha256Hex,
  publishAndVerify,
  type ThemeArtifact,
} from '@brewflocktechnologies-ui/theme-engine'
import { FileThemeStore, nodeFetcher } from '@brewflocktechnologies-ui/theme-engine/node'
import { runDrill, TARGET_MS } from '../../../scripts/rollback-drill.mjs'
import { runPilot } from '../../../scripts/pilot-run.mjs'
import { get } from './support/http'
import { startServers, type Running } from './support/server'

/** Publishing and rolling back, with the real built server and the engine's own store and commands. */

test("the rollback drill: publish A, publish B, lose B's font, the check fails, roll back, the check passes", async () => {
  const result = await runDrill()
  expect(result.steps.filter((s) => !s.ok).map((s) => s.label)).toEqual([])
  expect(result.pointer.revision).toBe(result.revisions.a)
  expect(result.decisionToHealthyMs).toBeLessThanOrEqual(TARGET_MS)
  // The log has the publishes, the failed check, the rollback, and who did each.
  expect(result.audit).toMatch(/publish ok .* drill-publisher/)
  expect(result.audit).toMatch(/check failed .* health-failed/)
  expect(result.audit).toMatch(/rollback ok .* drill-rollbacker/)
})

test('the pilot path: validate, report, store, publish, look at the page, roll back, publish again', async () => {
  const result = await runPilot()
  expect(result.stages.filter((s) => !s.ok).map((s) => s.stage)).toEqual([])
  expect(result.pointer.revision).toBe(result.revisions.pilot)
  expect(result.stages.map((s) => s.stage)).toContain('Publish the pilot revision again')
  // The log has both publishes of the pilot revision, the rollback, and who did each.
  expect(result.audit.match(/publish ok/g)).toHaveLength(3)
  expect(result.audit).toMatch(/rollback ok .* pilot-rollbacker/)
})

test.describe('a bad theme published by mistake', () => {
  let run: Running
  test.beforeAll(async () => {
    run = await startServers()
  })
  test.afterAll(async () => {
    await run.stop()
  })

  test('passes validation, fails the health check, and is rolled back by itself', async () => {
    const store = new FileThemeStore(run.themesDir)
    const pointer = (await store.getPointer('fontco'))!
    const good = (await store.getArtifact('fontco', pointer.revision))!
    const font = good.assets.find((a) => a.kind === 'font')!

    // A new revision: the same files, a different corner radius. It is valid, and every stored file is there.
    const bad = JSON.parse(JSON.stringify(good)) as ThemeArtifact
    bad.vars.shared['--ui-radius'] = '0.125rem'
    bad.revision = sha256Hex(
      JSON.stringify({
        contract: bad.contract,
        stage: bad.stage,
        density: bad.density,
        vars: bad.vars,
        assets: bad.assets,
        fonts: bad.fonts ?? [],
        icons: bad.icons ?? [],
      }),
    ).slice(0, 16)
    const files = await Promise.all(
      good.assets.map(async (a) => ({
        name: a.path,
        bytes: (await store.getAsset('fontco', good.revision, a.path))!,
      })),
    )
    await store.putArtifact('fontco', bad, files)

    // The font is lost on its way to readers (a CDN, a bad deploy): the app answers 404 for it.
    const flaky: typeof nodeFetcher = (url, init) =>
      url.endsWith(`/${bad.revision}/${font.path}`)
        ? Promise.resolve({ status: 404, headers: {}, body: new Uint8Array() })
        : nodeFetcher(url, init)

    const events: string[] = []
    const result = await publishAndVerify(
      { store, salt: 'spec-salt', onEvent: (e) => events.push(e.name) },
      {
        tenantId: 'fontco',
        revision: bad.revision,
        actor: { id: 'spec-publisher', role: 'publisher' },
        approvedBy: 'spec-approver',
        health: {
          fetcher: flaky,
          url: `http://127.0.0.1:${run.ports[0]}`,
          host: 'fontco.localhost',
        },
      },
    )
    expect(result).toMatchObject({
      ok: false,
      stage: 'health',
      rolledBack: { ok: true, to: good.revision },
    })
    expect(events).toEqual(['theme.published', 'theme.rollback'])

    // The readers get the revision that worked before.
    const page = await get(run.ports[0]!, 'fontco.localhost', '/')
    expect(page.status).toBe(200)
    expect(page.body).toContain(`data-theme-revision="${good.revision}"`)
    expect(page.headers['x-theme-source']).toBeUndefined()

    const audit = (await store.readAudit('fontco')).map((e) => `${e.action}:${e.result}`)
    expect(audit).toEqual(['publish:ok', 'check:failed', 'rollback:ok'])
  })
})
