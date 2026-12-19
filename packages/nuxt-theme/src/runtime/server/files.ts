import { verifyArtifact, verifyAssetBytes } from '@brewflocktechnologies-ui/theme-engine'
import { createError, defineEventHandler, getRequestURL, setResponseHeader } from 'h3'
import { useRuntimeConfig } from 'nitropack/runtime'
import hooks from '#platform-theme-hooks'
import { cachedCss } from '../../core/css.js'
import { emitThemeEvent } from '../../core/events.js'
import type { ThemeRuntimeConfig } from '../../types.js'

const TENANT = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/
const REVISION = /^[0-9a-f]{16}$/
const STORED = /^[0-9a-f]{16}\.[a-z0-9]{2,5}$/

const TYPES: Record<string, string> = {
  svg: 'image/svg+xml',
  png: 'image/png',
  webp: 'image/webp',
  ico: 'image/x-icon',
  woff2: 'font/woff2',
}

const notFound = () => {
  throw createError({ statusCode: 404, statusMessage: 'Not found' })
}

/**
 * Serves a tenant's stylesheet (`<base>/<tenant>/<revision>.css`) and stored files
 * (`<base>/<tenant>/<revision>/<file>`). Both are looked up by revision and verified before they are sent, and
 * both are immutable: the URL names the content.
 */
export default defineEventHandler(async (event) => {
  const config = (useRuntimeConfig(event) as unknown as { platformTheme: ThemeRuntimeConfig })
    .platformTheme
  const rest = getRequestURL(event).pathname.slice(config.assetsBase.length + 1)
  const [tenantId, second, file] = rest.split('/')
  if (!tenantId || !TENANT.test(tenantId) || !second) return notFound()

  const css = !file && second.endsWith('.css')
  const revision = css ? second.slice(0, -4) : second
  if (!REVISION.test(revision)) return notFound()
  if (!css && !(file && STORED.test(file))) return notFound()

  let artifact
  try {
    const raw = await hooks.themeSource.getArtifact(tenantId, revision)
    const v = raw == null ? null : verifyArtifact(raw, { tenantId, revision })
    artifact = v?.ok ? v.artifact : null
  } catch {
    artifact = null
  }
  if (!artifact) {
    setResponseHeader(event, 'cache-control', 'no-store')
    return notFound()
  }

  setResponseHeader(event, 'cache-control', 'public, max-age=31536000, immutable')
  setResponseHeader(event, 'x-content-type-options', 'nosniff')
  if (css) {
    setResponseHeader(event, 'content-type', 'text/css; charset=utf-8')
    return cachedCss(artifact, config.assetsBase, (hit) =>
      emitThemeEvent(hooks, config, hit ? 'theme.cache_hit' : 'theme.cache_miss', tenantId, {
        revision,
      }),
    ).text
  }

  const listed = artifact.assets.find((a: { path: string }) => a.path === file)
  const bytes =
    listed && hooks.themeSource.getAsset
      ? await hooks.themeSource.getAsset(tenantId, revision, file!).catch(() => null)
      : null
  if (!listed || !bytes || !verifyAssetBytes(listed, bytes)) {
    setResponseHeader(event, 'cache-control', 'no-store')
    return notFound()
  }
  setResponseHeader(
    event,
    'content-type',
    TYPES[file!.split('.').pop() ?? ''] ?? 'application/octet-stream',
  )
  // A logo is an image, never a document: it cannot run a script or load anything even if opened on its own.
  setResponseHeader(
    event,
    'content-security-policy',
    "default-src 'none'; style-src 'unsafe-inline'; sandbox",
  )
  return bytes
})
