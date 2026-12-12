import { sampleSeeds } from '@brewflocktechnologies-ui/ui-tokens/theme'
import { expect, test, type Page } from '@playwright/test'
import { runAxe } from './axe'
import { modes, storyUrl, type Mode } from './stories'

/**
 * The token maths (packages/tokens/scripts/contrast.ts) is checked against real components: axe measures the
 * colours the browser actually paints. Nuxt UI's defaults already fail in places and are waived there, so the
 * rule here is the same as for tenants everywhere: a tenant theme may not be worse than the default.
 */
const story = 'foundations-themes--primary-components'

async function failingNodes(page: Page, mode: Mode, seed: string): Promise<number> {
  await page.goto(storyUrl(story, mode, '', { seed }))
  await page.locator('[data-probe="primary"]').waitFor()
  await page.evaluate(() => document.fonts.ready)
  const results = await runAxe(page, (b) => b.withRules(['color-contrast']))
  return results.violations.reduce((n, v) => n + v.nodes.length, 0)
}

for (const mode of modes) {
  test(`tenant themes are no worse than the default for contrast [${mode}]`, async ({ page }) => {
    const base = await failingNodes(page, mode, 'green')
    const worse: string[] = []
    for (const seed of sampleSeeds.filter((s) => s !== 'green')) {
      const n = await failingNodes(page, mode, seed)
      if (n > base) worse.push(`${seed}: ${n} failing elements, the default has ${base}`)
    }
    expect(worse, worse.join('\n')).toEqual([])
  })
}
