import { expect, test, type Page } from '@playwright/test'
import { runAxe } from './axe'
import { modes, readStories, storyUrl, type Mode } from './stories'
import { targetSizeProblems } from './target-size-check'

/**
 * The tenant matrix: the four components the PRD names (button, badge, text field, card), every state, for the
 * baseline and the three demo tenants, in both modes. The rules are the kit's own: no serious accessibility
 * issue, 24 px targets, contrast no worse than the baseline, forced colours and reduced motion respected.
 * Bloom has the largest radius (16 px). The target check also runs with compact density.
 */
const matrix = readStories().filter((s) => s.tags.includes('visual'))
const tenants = ['baseline', 'northstar', 'trailhead', 'bloom'] as const
type Tenant = (typeof tenants)[number]

test('the four matrix stories exist', () => {
  expect(matrix.map((s) => s.id).sort()).toEqual([
    'components-atoms-badge--tenant-matrix',
    'components-atoms-button--tenant-matrix',
    'components-molecules-card--tenant-matrix',
    'components-molecules-textfield--tenant-matrix',
  ])
})

async function open(
  page: Page,
  id: string,
  mode: Mode,
  tenant: Tenant,
  density?: 'comfortable' | 'compact',
) {
  await page.goto(storyUrl(id, mode, '', { tenant, ...(density && { density }) }))
  await page.locator('#storybook-root [data-matrix]').waitFor()
  await page.evaluate(() => document.fonts.ready)
  // Transitions would make a colour read halfway.
  await page.addStyleTag({ content: '*{transition:none!important}' })
}

const rgb = (page: Page, css: string) =>
  page.evaluate((c) => {
    const ctx = document.createElement('canvas').getContext('2d')!
    ctx.fillStyle = '#000'
    ctx.fillStyle = c
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
    return [r!, g!, b!, a! / 255] as const
  }, css)

const lum = ([r, g, b]: readonly number[]) => {
  const f = (v: number) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * f(r!) + 0.7152 * f(g!) + 0.0722 * f(b!)
}
const ratio = (a: readonly number[], b: readonly number[]) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

for (const story of matrix) {
  for (const tenant of tenants) {
    for (const mode of modes) {
      test(`${story.id} [${tenant}, ${mode}] has no serious or critical accessibility issues`, async ({
        page,
      }) => {
        await open(page, story.id, mode, tenant)
        // color-contrast is measured below, against the baseline.
        const results = await runAxe(page, (b) =>
          b
            .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
            .disableRules(['color-contrast']),
        )
        const blocking = results.violations.filter(
          (v) => v.impact === 'serious' || v.impact === 'critical',
        )
        expect(blocking.map((v) => `${v.id}: ${v.help} (${v.nodes.length} nodes)`)).toEqual([])
      })
    }

    test(`${story.id} [${tenant}] has pointer targets of at least 24 x 24 px, comfortable and compact`, async ({
      page,
    }) => {
      for (const density of ['comfortable', 'compact'] as const) {
        await open(page, story.id, 'light', tenant, density)
        const problems = await targetSizeProblems(page)
        expect(problems, `${density}: ${problems.join('\n')}`).toEqual([])
      }
    })
  }
}

/** Whether every enabled input has a boundary (a border, an outline or a shadow) on the page as it is now. */
async function inputsBounded(page: Page, tenant: Tenant) {
  await open(page, 'components-molecules-textfield--tenant-matrix', 'light', tenant)
  const inputs = await page.locator('input:not(:disabled)').evaluateAll((els) =>
    els.map((el) => {
      const s = getComputedStyle(el)
      return {
        outline: s.outlineStyle,
        border: s.borderTopStyle,
        width: s.borderTopWidth,
        shadow: s.boxShadow,
      }
    }),
  )
  return inputs.every(
    (i) =>
      (i.border !== 'none' && i.width !== '0px') || i.outline !== 'none' || i.shadow !== 'none',
  )
}

/** The number of elements axe finds with too little text contrast. */
async function failing(page: Page, id: string, mode: Mode, tenant: Tenant) {
  await open(page, id, mode, tenant)
  const results = await runAxe(page, (b) => b.withRules(['color-contrast']))
  return results.violations.flatMap((v) => v.nodes.map((n) => n.target.join(' ')))
}

for (const story of matrix) {
  for (const mode of modes) {
    test(`${story.id} [${mode}]: no tenant has worse text contrast than the baseline`, async ({
      page,
    }) => {
      const base = await failing(page, story.id, mode, 'baseline')
      for (const tenant of tenants.filter((t) => t !== 'baseline')) {
        const found = await failing(page, story.id, mode, tenant)
        expect(
          found.length,
          `${tenant}: ${found.length} elements fail, the baseline has ${base.length}\n${found.join('\n')}`,
        ).toBeLessThanOrEqual(base.length)
      }
    })
  }
}

for (const mode of modes) {
  test(`the focus ring and the field border are no weaker than the baseline's [${mode}]`, async ({
    page,
  }) => {
    const id = 'components-molecules-textfield--tenant-matrix'
    const measure = async (tenant: Tenant) => {
      await open(page, id, mode, tenant)
      const page$ = await page.evaluate(() => {
        const input = document.querySelector<HTMLInputElement>('input:focus-visible, input:focus')!
        const plain = document.querySelector<HTMLInputElement>('input:not(:focus):not(:disabled)')!
        const bg = getComputedStyle(document.body).backgroundColor
        return {
          bg,
          ring: getComputedStyle(input).boxShadow,
          border: getComputedStyle(plain).boxShadow,
        }
      })
      const colourOf = (shadow: string) =>
        /(rgba?\([^)]*\)|oklch\([^)]*\)|color\([^)]*\))/.exec(shadow)?.[1] ?? ''
      const bg = await rgb(page, page$.bg)
      const ringColour = colourOf(page$.ring)
      const borderColour = colourOf(page$.border)
      return {
        ring: ratio(await rgb(page, ringColour), bg),
        border: ratio(await rgb(page, borderColour), bg),
      }
    }
    const base = await measure('baseline')
    for (const tenant of tenants.filter((t) => t !== 'baseline')) {
      const m = await measure(tenant)
      expect(
        m.ring,
        `${tenant} focus ring ${m.ring.toFixed(2)}:1, baseline ${base.ring.toFixed(2)}:1`,
      ).toBeGreaterThanOrEqual(Math.min(3, base.ring))
      expect(
        m.border,
        `${tenant} border ${m.border.toFixed(2)}:1, baseline ${base.border.toFixed(2)}:1`,
      ).toBeGreaterThanOrEqual(base.border - 0.01)
    }
  })
}

for (const tenant of tenants) {
  test(`hover changes a button's colour, and keeps its text readable [${tenant}]`, async ({
    page,
  }) => {
    await open(page, 'components-atoms-button--tenant-matrix', 'light', tenant)
    const button = page.getByRole('button', { name: 'solid' }).first()
    const read = () =>
      button.evaluate((el) => ({
        bg: getComputedStyle(el).backgroundColor,
        fg: getComputedStyle(el).color,
      }))
    await page.mouse.move(0, 0)
    const rest = await read()
    await button.hover()
    const hover = await read()
    expect(hover.bg).not.toBe(rest.bg)
    // The baseline is Nuxt UI's own green, whose hover state is below 3:1 (a recorded waiver in
    // docs/contrast-audit.md). A tenant must not be.
    if (tenant !== 'baseline')
      expect(ratio(await rgb(page, hover.fg), await rgb(page, hover.bg))).toBeGreaterThanOrEqual(3)
  })

  test(`forced colours keep text and controls visible [${tenant}]`, async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await open(page, 'components-atoms-button--tenant-matrix', 'light', tenant)
    const buttons = await page.getByRole('button').evaluateAll((els) =>
      els
        .filter((el) => !(el as HTMLButtonElement).disabled)
        .map((el) => {
          const s = getComputedStyle(el)
          return {
            name: el.textContent?.trim(),
            fg: s.color,
            bg: s.backgroundColor,
            border: s.borderTopColor,
            width: s.borderTopWidth,
          }
        }),
    )
    expect(buttons.length).toBeGreaterThan(10)
    const bad: string[] = []
    for (const b of buttons) {
      const fg = await rgb(page, b.fg)
      const bg = await rgb(page, b.bg.includes('0)') || b.bg === 'transparent' ? 'canvas' : b.bg)
      if (fg[3] === 0 || ratio(fg, bg) < 3) bad.push(`${b.name}: ${b.fg} on ${b.bg}`)
    }
    expect(bad).toEqual([])

    // Nuxt UI draws an input's boundary with a box shadow, which forced colours removes. That is Nuxt UI's own
    // behaviour and is the same for every tenant, so a tenant may not be worse than the baseline.
    const base = await inputsBounded(page, 'baseline')
    if (tenant !== 'baseline')
      expect(
        await inputsBounded(page, tenant),
        'a tenant lost the input boundary the baseline has',
      ).toBe(base)
  })

  test(`nothing keeps moving when motion is reduced [${tenant}]`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    for (const id of matrix.map((s) => s.id)) {
      await open(page, id, 'light', tenant)
      await page.waitForTimeout(300)
      const running = await page.evaluate(() =>
        document
          .getAnimations()
          .filter(
            (a) =>
              a.playState === 'running' &&
              a.effect?.getComputedTiming().iterations === Infinity &&
              // A loading button's icon is Nuxt UI's own spinner and keeps turning: it is a progress indicator,
              // not decoration. The kit's own spinner (PSpinner) stops, and has its own test.
              !(a.effect as KeyframeEffect).target?.closest('button'),
          )
          .map((a) => (a as CSSAnimation).animationName ?? a.id),
      )
      expect(running, `${id} has running animations`).toEqual([])
    }
  })
}
