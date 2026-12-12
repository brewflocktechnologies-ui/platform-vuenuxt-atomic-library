import { expect, test } from '@playwright/test'
import { runAxe } from './axe'
import { modes, readStories, storyUrl } from './stories'

/**
 * Rules switched off here.
 * color-contrast: Nuxt UI's defaults fail AA in places. Each failing pair is documented and waived in
 * docs/contrast-audit.md (packages/tokens/src/a11y-waivers.json), checked by `pnpm contrast`, and
 * tests/contrast-rendered.spec.ts checks that no tenant theme is worse than the default in the browser.
 */
const WAIVED = ['color-contrast']

const stories = readStories().filter((s) => !s.tags.includes('selftest'))

for (const story of stories) {
  for (const mode of modes) {
    test(`${story.id} [${mode}] has no serious or critical accessibility issues`, async ({
      page,
    }) => {
      await page.goto(storyUrl(story.id, mode))
      await page.locator('#storybook-root > *').first().waitFor()
      const results = await runAxe(page, (b) =>
        b.withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).disableRules(WAIVED),
      )
      const blocking = results.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      )
      expect(
        blocking.map((v) => `${v.id}: ${v.help} (${v.nodes.length} nodes)`),
        'Fix these or record a reviewed waiver',
      ).toEqual([])
    })
  }
}
