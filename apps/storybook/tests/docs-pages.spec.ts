import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'
import { runAxe } from './axe'

/** The guideline and usage pages (MDX) all open, have a heading, and have no serious accessibility problem. */
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const index = JSON.parse(readFileSync(join(root, 'storybook-static', 'index.json'), 'utf8')) as {
  entries: Record<string, { id: string; title: string; name: string; type: string; tags: string[] }>
}
const docs = Object.values(index.entries).filter(
  (e) => e.type === 'docs' && !e.tags.includes('autodocs'),
)
const meta = JSON.parse(
  readFileSync(join(root, '../../packages/ui-kit/src/components.meta.json'), 'utf8'),
) as Array<{ name: string; lifecycle: string }>

test('the documentation has its sections', () => {
  const titles = docs.map((d) => d.title)
  for (const t of [
    'Introduction',
    'Introduction/Principles',
    'Foundations/Accessibility',
    'Content/Voice and tone',
    'Content/Microcopy',
  ]) {
    expect(titles, t).toContain(t)
  }
  expect(titles.filter((t) => t.startsWith('Patterns/')).length).toBe(6)
  expect(titles.filter((t) => t.startsWith('Components/') && t.endsWith('/Usage')).length).toBe(
    meta.length,
  )
})

test('each usage page carries its lifecycle as a tag, equal to components.meta.json', () => {
  for (const m of meta) {
    const page = docs.find((d) => d.title.endsWith(`/${m.name.slice(1)}/Usage`))
    expect(page, m.name).toBeDefined()
    expect(page!.tags, m.name).toContain(`lifecycle:${m.lifecycle}`)
  }
})

for (const page of docs) {
  test(`${page.title} opens, has a heading and no serious accessibility problem`, async ({
    page: browser,
  }) => {
    const errors: string[] = []
    browser.on('pageerror', (e) => errors.push(e.message))
    await browser.goto(`/iframe.html?id=${page.id}&viewMode=docs`)
    await browser.locator('.sbdocs-content h1').first().waitFor()
    const axe = await runAxe(
      browser,
      (b) => b.withTags(['wcag2a', 'wcag2aa']).disableRules(['color-contrast']),
      '.sbdocs-content',
    )
    expect(
      axe.violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .map((v) => `${v.id}: ${v.help}`),
    ).toEqual([])
    expect(errors).toEqual([])
  })
}
