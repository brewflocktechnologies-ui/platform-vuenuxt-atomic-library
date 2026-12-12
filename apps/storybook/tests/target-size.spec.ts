import { expect, test } from '@playwright/test'
import { readStories, storyUrl } from './stories'

/**
 * WCAG 2.2 AA 2.5.8 Target Size (Minimum). A pointer target must be at least 24 x 24 CSS px, unless:
 *  - Spacing: it is smaller, but a 24 px circle centred on it touches no other target.
 *  - Inline: it is a link inside a sentence.
 * The target is the control, or the label that wraps it, whichever is larger.
 * Applies to the kit's component stories. Nuxt UI draws some controls smaller than 24 px (a 16 px checkbox,
 * a 20 px switch); they pass through the spacing rule, so the rule must keep holding wherever they are placed.
 */
const stories = readStories().filter((s) => s.title.startsWith('Components/'))

const CONTROLS =
  'button, a[href], input:not([type="hidden"]), textarea, select, [role="switch"], [role="checkbox"], [role="combobox"], [role="button"]'

for (const story of stories) {
  test(`${story.id} has pointer targets of at least 24 x 24 px (or isolated)`, async ({ page }) => {
    await page.goto(storyUrl(story.id, 'light'))
    await page.locator('#storybook-root > *').first().waitFor()
    await page.waitForTimeout(150)
    const problems = await page.evaluate((selector) => {
      type Box = { el: HTMLElement; x: number; y: number; w: number; h: number }
      const boxes: Box[] = []
      for (const el of document.querySelectorAll<HTMLElement>('#storybook-root *')) {
        if (!el.matches(selector)) continue
        const style = getComputedStyle(el)
        if (
          style.visibility === 'hidden' ||
          style.display === 'none' ||
          el.hasAttribute('disabled')
        )
          continue
        let r = el.getBoundingClientRect()
        const label =
          el.closest('label') ??
          (el.id ? document.querySelector<HTMLElement>(`label[for="${el.id}"]`) : null)
        if (label) {
          const lr = label.getBoundingClientRect()
          // A wrapping label is part of the target. A label elsewhere only counts when it touches the control.
          if (label.contains(el) && lr.width * lr.height > r.width * r.height) r = lr
        }
        if (r.width === 0 && r.height === 0) continue
        boxes.push({ el, x: r.x, y: r.y, w: r.width, h: r.height })
      }
      const dist = (px: number, py: number, b: Box) => {
        const dx = Math.max(b.x - px, 0, px - (b.x + b.w))
        const dy = Math.max(b.y - py, 0, py - (b.y + b.h))
        return Math.hypot(dx, dy)
      }
      const out: string[] = []
      for (const b of boxes) {
        if (b.w >= 24 && b.h >= 24) continue
        const inline = b.el.tagName === 'A' && getComputedStyle(b.el).display === 'inline'
        if (inline) continue
        const cx = b.x + b.w / 2
        const cy = b.y + b.h / 2
        const crowded = boxes.some(
          (o) => o !== b && !b.el.contains(o.el) && !o.el.contains(b.el) && dist(cx, cy, o) < 12,
        )
        if (!crowded) continue
        out.push(
          `${b.el.tagName.toLowerCase()} is ${Math.round(b.w)} x ${Math.round(b.h)} and another target is within 24 px`,
        )
      }
      return out
    }, CONTROLS)
    expect(problems, problems.join('\n')).toEqual([])
  })
}
