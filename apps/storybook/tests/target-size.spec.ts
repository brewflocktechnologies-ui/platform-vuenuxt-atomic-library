import { expect, test } from '@playwright/test'
import { readStories, storyUrl } from './stories'
import { targetSizeProblems } from './target-size-check'

// The rule and how it is measured are in target-size-check.ts.
const stories = readStories().filter((s) => s.title.startsWith('Components/'))

for (const story of stories) {
  test(`${story.id} has pointer targets of at least 24 x 24 px (or isolated)`, async ({ page }) => {
    await page.goto(storyUrl(story.id, 'light'))
    await page.locator('#storybook-root > *').first().waitFor()
    const problems = await targetSizeProblems(page)
    expect(problems, problems.join('\n')).toEqual([])
  })
}
