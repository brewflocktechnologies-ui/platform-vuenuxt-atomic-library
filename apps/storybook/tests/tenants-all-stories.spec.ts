import { expect, test } from '@playwright/test'
import { runAxe } from './axe'
import { modes, readStories, storyUrl } from './stories'

/**
 * Every story, for each demo tenant, in both modes: no serious or critical accessibility issue, and no more
 * low-contrast text than the baseline has. Too slow for every pull request, so it runs on the nightly schedule
 * (`TENANT_NIGHTLY=1`, see .github/workflows/tenants-nightly.yml). A failure opens an issue and does not block
 * a pull request until the backlog is cleared; then the job becomes required.
 */
test.skip(!process.env.TENANT_NIGHTLY, 'Runs on the nightly schedule only')

const stories = readStories().filter((s) => !s.tags.includes('selftest'))
const tenants = ['northstar', 'trailhead', 'bloom'] as const

for (const story of stories) {
  for (const mode of modes) {
    test(`${story.id} [${mode}] is accessible in every demo tenant`, async ({ page }) => {
      const contrast = async (tenant: string) => {
        await page.goto(storyUrl(story.id, mode, '', { tenant }))
        await page.locator('#storybook-root > *').first().waitFor()
        const r = await runAxe(page, (b) => b.withRules(['color-contrast']))
        return r.violations.reduce((n, v) => n + v.nodes.length, 0)
      }
      const base = await contrast('baseline')
      for (const tenant of tenants) {
        await page.goto(storyUrl(story.id, mode, '', { tenant }))
        await page.locator('#storybook-root > *').first().waitFor()
        const results = await runAxe(page, (b) =>
          b
            .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
            .disableRules(['color-contrast']),
        )
        const blocking = results.violations
          .filter((v) => v.impact === 'serious' || v.impact === 'critical')
          .map((v) => `${v.id}: ${v.help} (${v.nodes.length} nodes)`)
        expect(blocking, `${tenant}`).toEqual([])
        const failing = await contrast(tenant)
        expect(
          failing,
          `${tenant}: ${failing} low-contrast elements, the baseline has ${base}`,
        ).toBeLessThanOrEqual(base)
      }
    })
  }
}
