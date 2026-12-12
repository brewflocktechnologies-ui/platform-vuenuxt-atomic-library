import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { modes, readStories, storyUrl } from './stories'

/**
 * Rules switched off, each with the step that turns it back on.
 * color-contrast: Nuxt UI's defaults fail AA in places (see Foundations/Contrast). Step 05 audits
 * every pair and replaces this switch with a reviewed waiver list.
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
      const results = await new AxeBuilder({ page })
        .include('#storybook-root')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .disableRules(WAIVED)
        .analyze()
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
