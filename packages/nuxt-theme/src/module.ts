import { defineNuxtModule } from '@nuxt/kit'
import type { NuxtModule } from '@nuxt/schema'

export interface ThemeModuleOptions {
  /** Name of the cookie that holds the reader's colour mode (`light` or `dark`). Read on the server. */
  modeCookie: string
  /** Where theme files are served from. A tenant's files live under `<assetsBase>/<tenantId>/<revision>/`. */
  assetsBase: string
}

export const MODULE_NAME = '@brewflocktechnologies-ui/nuxt-theme'

export const DEFAULTS: ThemeModuleOptions = { modeCookie: 'p-mode', assetsBase: '/themes' }

/**
 * Shell for the tenant theme module. The module does nothing yet: tenant resolution, per-request styles,
 * the mode cookie and cache headers arrive with the server rendering work (Plan 2, Step 05).
 * Adding it to `nuxt.config.ts` today changes nothing about the page.
 */
const themeModule: NuxtModule<ThemeModuleOptions> = defineNuxtModule<ThemeModuleOptions>({
  meta: {
    name: MODULE_NAME,
    configKey: 'platformTheme',
    compatibility: { nuxt: '^4.0.0' },
  },
  defaults: DEFAULTS,
  setup() {
    // Intentionally empty. See the note above.
  },
})

export default themeModule
