import { computed } from 'vue'
import { createThemeState, themeStateKey } from '@brewflocktechnologies-ui/ui-kit'
import { defineNuxtPlugin, useHead, useRequestEvent, useRuntimeConfig, useState } from '#imports'
import { toPublic } from '../core/css.js'
import type { PublicTheme, RequestTheme, ThemeRuntimeConfig } from '../types.js'

/**
 * Puts the request's theme into the page and into the kit's theme state. On the server it reads what the Nitro
 * plugin chose for this request. In the browser it reads the same value from the page's own payload, so the
 * two sides agree and nothing is fetched again.
 */
export default defineNuxtPlugin({
  name: 'platform-theme',
  enforce: 'pre',
  setup(nuxtApp) {
    const state = useState<PublicTheme | null>('platform-theme', () => null)
    if (import.meta.server) {
      const config = useRuntimeConfig().platformTheme as ThemeRuntimeConfig
      const ctx = useRequestEvent()?.context.platformTheme as
        Omit<RequestTheme, 'nonce'> | undefined
      if (ctx) state.value = toPublic(ctx, config.assetsBase)
    }
    const t = state.value
    const themeState = createThemeState({
      artifact: t?.artifact ?? null,
      mode: t?.mode ?? null,
      density: t?.density ?? 'comfortable',
    })
    // Nuxt's colour mode, stored in the cookie, is the one source of truth for the mode. The kit's
    // PThemeToggle and useThemeMode use it instead of the browser's own storage. The colour mode plugin
    // runs after this one, so it is looked up once every plugin has run.
    nuxtApp.hook('app:created', () => {
      const colorMode = nuxtApp.$colorMode
      if (!colorMode) return
      themeState.modeBinding = {
        preference: computed({
          get: () =>
            colorMode.preference === 'dark' || colorMode.preference === 'light'
              ? colorMode.preference
              : 'auto',
          set: (v) => {
            colorMode.preference = v === 'auto' ? 'system' : v
          },
        }),
        // Before the browser has worked out `system`, the value is not light or dark: use the reader's
        // choice, then the mode the server rendered.
        resolved: computed(() => {
          for (const v of [colorMode.value, colorMode.preference])
            if (v === 'dark' || v === 'light') return v
          return t?.mode ?? 'light'
        }),
      }
    })
    // The kit's PlatformUI plugin keeps a state that is already provided.
    nuxtApp.vueApp.provide(themeStateKey, themeState)
    if (!t) return

    useHead({
      htmlAttrs: {
        class: t.mode,
        'data-density': t.density,
        ...(t.tenantId && { 'data-theme-tenant': t.tenantId }),
        ...(t.revision && { 'data-theme-revision': t.revision }),
      },
      link: [
        ...(t.css
          ? [
              {
                rel: 'stylesheet',
                href: t.css.href,
                integrity: t.css.integrity,
                crossorigin: 'anonymous' as const,
              },
            ]
          : []),
        ...t.preloads.map((href) => ({
          rel: 'preload',
          as: 'font',
          type: 'font/woff2',
          href,
          crossorigin: 'anonymous' as const,
        })),
        ...(t.assets.favicon ? [{ rel: 'icon', href: t.assets.favicon }] : []),
      ],
    })
  },
})
