import { defineNuxtPlugin, useRequestEvent, useRoute, useRuntimeConfig, useState } from '#imports'
import { buildVitalPayload, deviceClass, routeFamily } from '../core/vitals.js'
import type { PublicTheme } from '../types.js'

/**
 * Optional. Reports LCP, INP and CLS from real readers to the address the app chose with `vitals.endpoint`.
 * Without that address the module does not add this plugin, and nothing is measured or sent.
 */
export default defineNuxtPlugin({
  name: 'platform-theme-vitals',
  setup(nuxtApp) {
    // The tenant hash is made on the server, where the secret salt is. The browser only carries it along.
    const hash = useState<string>('platform-theme-hash', () => '')
    if (import.meta.server) {
      const ctx = useRequestEvent()?.context.platformTheme as { tenantHash?: string } | undefined
      hash.value = ctx?.tenantHash ?? ''
      return
    }
    const config = useRuntimeConfig().public.platformThemeVitals as {
      endpoint: string
      kitVersion?: string
    }
    const theme = useState<PublicTheme | null>('platform-theme')
    const route = useRoute()
    // A baseline page has no tenant to report for.
    if (!config?.endpoint || !hash.value) return

    nuxtApp.hook('app:mounted', async () => {
      const { onLCP, onINP, onCLS } = await import('web-vitals')
      const send = (metric: { name: string; value: number; rating: string }) => {
        const payload = buildVitalPayload(metric, {
          tenant: hash.value,
          revision: theme.value?.revision ?? 'baseline',
          kitVersion: config.kitVersion,
          route: routeFamily(route.matched.at(-1)?.path, route.path),
          device: deviceClass(window.innerWidth),
        })
        if (!payload) return
        const body = JSON.stringify(payload)
        if (!navigator.sendBeacon?.(config.endpoint, new Blob([body], { type: 'text/plain' })))
          void fetch(config.endpoint, { method: 'POST', body, keepalive: true }).catch(() => {})
      }
      onLCP(send)
      onINP(send)
      onCLS(send)
    })
  },
})
