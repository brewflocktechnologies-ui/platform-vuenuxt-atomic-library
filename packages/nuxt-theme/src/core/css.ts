import {
  compileFontFaces,
  compileToCss,
  sha256Integrity,
} from '@brewflocktechnologies-ui/theme-engine'
import type { ArtifactAsset, ThemeArtifact } from '@brewflocktechnologies-ui/theme-engine'
import { assetUrl, fontPreloads } from '@brewflocktechnologies-ui/theme-engine'
import type { PublicTheme, RequestTheme } from '../types.js'

export interface RenderedCss {
  text: string
  integrity: string
}

/** The stylesheet of a verified artefact: its variables for `:root`, then its font faces. */
export function renderThemeCss(artifact: ThemeArtifact, assetsBase: string): RenderedCss {
  const text = [
    compileToCss(artifact),
    compileFontFaces(
      {
        tenantId: artifact.tenantId,
        revision: artifact.revision,
        fonts: artifact.fonts ?? [],
        assets: artifact.assets,
      },
      { baseUrl: assetsBase },
    ),
  ]
    .filter(Boolean)
    .join('\n')
  return { text, integrity: sha256Integrity(text) }
}

/** The stylesheet's address: content addressed, so it can be cached for ever. */
export const cssPath = (assetsBase: string, tenantId: string, revision: string): string =>
  `${assetsBase}/${tenantId}/${revision}.css`

/**
 * An artefact's stylesheet, computed once for each tenant and revision. The key is a hash of the artefact's
 * content, so a revision always maps to the same text, and nothing here depends on who is asking.
 */
const cache = new Map<string, RenderedCss>()
const CACHE_LIMIT = 500

export function cachedCss(
  artifact: ThemeArtifact,
  assetsBase: string,
  onLookup?: (hit: boolean) => void,
): RenderedCss {
  const key = `${assetsBase}|${artifact.tenantId}|${artifact.revision}`
  const hit = cache.get(key)
  onLookup?.(hit !== undefined)
  if (hit) return hit
  const made = renderThemeCss(artifact, assetsBase)
  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value as string)
  cache.set(key, made)
  return made
}

/** Test helper. */
export const clearCssCache = (): void => cache.clear()

/** What the browser receives for a request: no report, and addresses instead of file names. */
export function toPublic(theme: Omit<RequestTheme, 'nonce'>, assetsBase: string): PublicTheme {
  const a = theme.artifact
  if (!a) {
    // A tenant served with the baseline does not claim to be themed.
    return {
      tenantId: null,
      name: null,
      revision: null,
      mode: theme.mode,
      density: theme.density,
      origin: theme.origin,
      artifact: null,
      css: null,
      assets: {},
      preloads: [],
    }
  }
  const css = cachedCss(a, assetsBase)
  const url = (kind: ArtifactAsset['kind']) => {
    const found = a.assets.find((x) => x.kind === kind)
    return found ? assetUrl(assetsBase, a.tenantId, a.revision, found.path) : undefined
  }
  const logo = url('logo')
  const logoDark = url('logo-dark')
  const favicon = url('favicon')
  return {
    tenantId: a.tenantId,
    name: a.name,
    revision: a.revision,
    mode: theme.mode,
    density: theme.density,
    origin: theme.origin,
    artifact: { tenantId: a.tenantId, revision: a.revision, density: a.density, vars: a.vars },
    css: { href: cssPath(assetsBase, a.tenantId, a.revision), integrity: css.integrity },
    assets: { ...(logo && { logo }), ...(logoDark && { logoDark }), ...(favicon && { favicon }) },
    preloads: fontPreloads(
      { tenantId: a.tenantId, revision: a.revision, fonts: a.fonts ?? [], assets: a.assets },
      { baseUrl: assetsBase },
    ),
  }
}
