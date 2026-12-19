import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { BrowserContext, Locator, Page } from '@playwright/test'

export const readJson = (file: string) => JSON.parse(readFileSync(file, 'utf8'))

/** The current artefact of a tenant, from a themes folder. */
export function currentArtifact(dir: string, tenant: string) {
  const { revision } = readJson(join(dir, tenant, 'pointer.json'))
  return readJson(join(dir, tenant, 'revisions', `${revision}.json`)) as {
    revision: string
    name: string
    vars: {
      shared: Record<string, string>
      light: Record<string, string>
      dark: Record<string, string>
    }
    fonts?: Array<{ family: string; asset: string }>
    assets: Array<{ kind: string; path: string }>
  }
}

/** The colour the tenant's primary shade must paint, as the browser computes it (so formats do not matter). */
export async function primaryColour(
  page: Page,
  artifact: ReturnType<typeof currentArtifact>,
  mode: 'light' | 'dark',
) {
  const ref = artifact.vars[mode]['--ui-primary'] as string
  const shade = /var\((--ui-color-primary-\d+)\)/.exec(ref)![1]!
  const value = artifact.vars.shared[shade]!
  return page.evaluate((c) => {
    const el = document.createElement('i')
    el.style.backgroundColor = c
    document.body.appendChild(el)
    const out = getComputedStyle(el).backgroundColor
    el.remove()
    return out
  }, value)
}

export const background = (el: Locator) => el.evaluate((n) => getComputedStyle(n).backgroundColor)

/** The colour the browser paints for `var(--ui-primary)` at this element. */
export const primaryAt = (el: Locator) =>
  el.evaluate((node) => {
    const probe = document.createElement('i')
    probe.style.backgroundColor = 'var(--ui-primary)'
    node.appendChild(probe)
    const colour = getComputedStyle(probe).backgroundColor
    probe.remove()
    return colour
  })

export const luminance = (page: Page, colour: string) =>
  page.evaluate((c) => {
    const ctx = document.createElement('canvas').getContext('2d')!
    ctx.fillStyle = '#000'
    ctx.fillStyle = c
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data).map((v) => {
      const s = v / 255
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
  }, colour)

export const origin = (tenant: string, port: number) => `http://${tenant}.localhost:${port}`

export async function setMode(
  context: BrowserContext,
  tenant: string,
  port: number,
  mode: 'light' | 'dark',
) {
  await context.addCookies([{ name: 'p-mode', value: mode, url: origin(tenant, port) }])
}

/** Stops buttons fading between colours, so a test reads the final colour. */
export const stopTransitions = (page: Page) =>
  page.addStyleTag({
    content: '*, *::before, *::after { transition: none !important; animation: none !important }',
  })
