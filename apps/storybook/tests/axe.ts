import AxeBuilder from '@axe-core/playwright'
import type { AxeResults } from 'axe-core'
import type { Page } from '@playwright/test'

/**
 * Runs axe on the story root. Storybook's a11y addon runs axe in the same page when a story renders, and axe
 * allows only one run at a time, so a run that collides with it is retried.
 */
export async function runAxe(
  page: Page,
  configure: (builder: AxeBuilder) => AxeBuilder = (b) => b,
  include = '#storybook-root',
): Promise<AxeResults> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await configure(new AxeBuilder({ page }).include(include)).analyze()
    } catch (error) {
      if (attempt >= 5 || !String(error).includes('Axe is already running')) throw error
      await page.waitForTimeout(400)
    }
  }
}
