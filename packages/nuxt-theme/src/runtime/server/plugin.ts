import { appendResponseHeader, getRequestHeader, getRequestURL, setResponseHeader } from 'h3'
import { defineNitroPlugin, useRuntimeConfig } from 'nitropack/runtime'
import hooks from '#platform-theme-hooks'
import { addNonce, makeNonce, policyFor, VARY } from '../../core/headers.js'
import { pickMode, readCookie } from '../../core/mode.js'
import { emitResolveEvents, tenantHash } from '../../core/events.js'
import { resolveTheme } from '../../core/resolve.js'
import type { ThemeRuntimeConfig } from '../../types.js'

/** The parts of a page that Nuxt's renderer hands over before it sends it. */
interface RenderedHtml {
  head: string[]
  bodyPrepend: string[]
  body: string[]
  bodyAppend: string[]
}

/**
 * Runs for every request. Chooses the tenant's theme and mode and puts them on `event.context`, which lives
 * for this request only. Nothing is kept in a variable here: the next request starts from nothing.
 */
export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('request', async (event) => {
    const config = (useRuntimeConfig(event) as unknown as { platformTheme: ThemeRuntimeConfig })
      .platformTheme
    const path = getRequestURL(event).pathname
    // Build files, the theme files themselves and Nuxt's own endpoints have no theme of their own.
    if (
      path.startsWith('/_nuxt/') ||
      path.startsWith('/__nuxt') ||
      path.startsWith(`${config.assetsBase}/`)
    )
      return

    const mode = pickMode(
      readCookie(getRequestHeader(event, 'cookie'), config.modeCookie),
      getRequestHeader(event, 'sec-ch-prefers-color-scheme'),
    )
    const started = performance.now()
    const theme = await resolveTheme(hooks, event, mode, { timeoutMs: config.readTimeoutMs })
    emitResolveEvents(hooks, config, theme, performance.now() - started)
    const nonce = config.cspNonce || config.csp.includes('{nonce}') ? makeNonce() : undefined
    event.context.platformTheme = {
      ...theme,
      nonce,
      ...(config.vitals && theme.tenantId && { tenantHash: tenantHash(config, theme.tenantId) }),
    }

    setResponseHeader(event, 'x-theme-key', theme.themeKey)
    appendResponseHeader(event, 'vary', VARY)
    setResponseHeader(event, 'accept-ch', 'Sec-CH-Prefers-Color-Scheme')
    if (theme.origin !== 'current' && theme.degradedReason)
      setResponseHeader(event, 'x-theme-source', theme.origin)
    if (config.csp)
      setResponseHeader(event, 'content-security-policy', policyFor(config.csp, nonce))
  })

  const onRenderHtml = (
    html: RenderedHtml,
    { event }: { event: { context: Record<string, unknown> } },
  ) => {
    const nonce = (event.context.platformTheme as { nonce?: string } | undefined)?.nonce
    if (!nonce) return
    html.head = html.head.map((s: string) => addNonce(s, nonce))
    html.bodyPrepend = html.bodyPrepend.map((s: string) => addNonce(s, nonce))
    html.body = html.body.map((s: string) => addNonce(s, nonce))
    html.bodyAppend = html.bodyAppend.map((s: string) => addNonce(s, nonce))
  }
  ;(nitroApp.hooks as unknown as { hook: (name: string, fn: typeof onRenderHtml) => void }).hook(
    'render:html',
    onRenderHtml,
  )
})
