import {
  addImports,
  addPlugin,
  addServerHandler,
  addServerPlugin,
  createResolver,
  resolvePath,
  defineNuxtModule,
  useLogger,
} from '@nuxt/kit'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { NuxtModule } from '@nuxt/schema'
import type { ThemeRuntimeConfig } from './types.js'

export interface ThemeModuleOptions {
  /** Name of the cookie that holds the reader's colour mode (`light`, `dark` or `system`). Read on the server. */
  modeCookie: string
  /** Where theme files are served from: `<assetsBase>/<tenantId>/<revision>.css` and `.../<revision>/<file>`. */
  assetsBase: string
  /**
   * The file that tells the module who the tenant is and where themes are kept (see `defineThemeHooks`). A path
   * or a Nuxt alias such as `~~/server/theme-hooks`. Without it every request gets the baseline theme.
   */
  hooks?: string
  /** Make a nonce for each response and put it on every inline script and style. Needed for a strict CSP. */
  cspNonce: boolean
  /**
   * A Content-Security-Policy header to send, with `{nonce}` where the response's nonce goes. The module does not
   * choose a policy for you. Leave it empty to set the header yourself.
   */
  csp: string
  /**
   * A secret for the tenant hash in telemetry events. Set one (the same on every server) to follow a tenant over
   * time. Empty means each process makes its own, so hashes differ between processes.
   */
  eventSalt: string
  /**
   * How long one read from the theme store may take, in milliseconds. A slower read counts as a failure and the
   * request is served from the last known good revision, or the baseline.
   */
  readTimeoutMs: number
  /**
   * Report LCP, INP and CLS from real readers. Give the address that receives them (a POST of one small JSON
   * body per metric). Empty means off: nothing is measured and nothing is sent.
   */
  vitals: { endpoint: string }
}

export const MODULE_NAME = '@brewflocktechnologies-ui/nuxt-theme'

export const DEFAULTS: ThemeModuleOptions = {
  modeCookie: 'p-mode',
  assetsBase: '/_theme',
  cspNonce: false,
  csp: '',
  eventSalt: '',
  readTimeoutMs: 2000,
  vitals: { endpoint: '' },
}

/** The kit's version, for telemetry. Left out when it cannot be found: it is only a label. */
async function readKitVersion(): Promise<string | undefined> {
  try {
    const entry = await resolvePath('@brewflocktechnologies-ui/ui-kit')
    const dir = dirname(entry)
    for (const up of ['..', '../..']) {
      const file = join(dir, up, 'package.json')
      if (!existsSync(file)) continue
      const pkg = JSON.parse(readFileSync(file, 'utf8')) as { name?: string; version?: string }
      if (pkg.name === '@brewflocktechnologies-ui/ui-kit') return pkg.version
    }
  } catch {
    /* not installed under that name */
  }
  return undefined
}

const ASSETS_BASE = /^\/[A-Za-z0-9._~/-]*[A-Za-z0-9._~-]$/

/**
 * Resolves the tenant on each request, writes the tenant's theme into the server HTML, and keeps tenants apart.
 * List it **before** `@nuxt/ui`, so the colour mode is stored in the cookie the server can read.
 */
const themeModule: NuxtModule<ThemeModuleOptions> = defineNuxtModule<ThemeModuleOptions>({
  meta: {
    name: MODULE_NAME,
    configKey: 'platformTheme',
    compatibility: { nuxt: '^4.0.0' },
  },
  defaults: DEFAULTS,
  async setup(options, nuxt) {
    const logger = useLogger('platform-theme')
    const { resolve } = createResolver(import.meta.url)

    if (
      !ASSETS_BASE.test(options.assetsBase) ||
      options.assetsBase.includes('..') ||
      options.assetsBase.includes('//')
    )
      throw new Error(
        `[platform-theme] assetsBase must be a path such as "/_theme". Got "${options.assetsBase}".`,
      )
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(options.modeCookie))
      throw new Error(
        `[platform-theme] modeCookie is not a valid cookie name: "${options.modeCookie}".`,
      )

    // The colour mode lives in a cookie, so the server knows it before the first byte is sent.
    const colorMode =
      (nuxt.options as unknown as { colorMode?: Record<string, unknown> }).colorMode ?? {}
    ;(nuxt.options as unknown as { colorMode: Record<string, unknown> }).colorMode = {
      storage: 'cookie',
      storageKey: options.modeCookie,
      // The colour mode's own way of switching off transitions adds a <style> element with no nonce, which a
      // strict policy blocks. Without it, colours ease over a short transition when the mode changes.
      disableTransition: false,
      ...colorMode,
    }

    if (
      !Number.isInteger(options.readTimeoutMs) ||
      options.readTimeoutMs < 100 ||
      options.readTimeoutMs > 30_000
    )
      throw new Error(
        `[platform-theme] readTimeoutMs must be a whole number from 100 to 30000. Got "${options.readTimeoutMs}".`,
      )
    const vitalsEndpoint = options.vitals?.endpoint ?? ''
    if (vitalsEndpoint && !/^(\/(?!\/)[^\s]*|https:\/\/[^\s]+)$/.test(vitalsEndpoint))
      throw new Error(
        `[platform-theme] vitals.endpoint must be a path on this site or an https address. Got "${vitalsEndpoint}".`,
      )
    const vitalsOn = vitalsEndpoint !== ''
    const kitVersion = await readKitVersion()
    const config: ThemeRuntimeConfig = {
      modeCookie: options.modeCookie,
      assetsBase: options.assetsBase,
      cspNonce: options.cspNonce || options.csp.includes('{nonce}'),
      csp: options.csp,
      eventSalt: options.eventSalt,
      readTimeoutMs: options.readTimeoutMs,
      ...(kitVersion && { kitVersion }),
      ...(vitalsOn && { vitals: true }),
    }
    const runtime = nuxt.options.runtimeConfig as unknown as Record<string, unknown>
    runtime.platformTheme = config
    if (vitalsOn) {
      const pub = (runtime.public ?? {}) as Record<string, unknown>
      pub.platformThemeVitals = { endpoint: vitalsEndpoint, ...(kitVersion && { kitVersion }) }
      runtime.public = pub
    }

    nuxt.hook('nitro:config', (nitro) => {
      const target = nitro as { alias?: Record<string, string> }
      target.alias = {
        ...target.alias,
        '#platform-theme-hooks': options.hooks ?? resolve('./runtime/server/no-hooks'),
      }
    })
    addServerPlugin(resolve('./runtime/server/plugin'))
    addServerHandler({
      route: `${options.assetsBase}/**`,
      handler: resolve('./runtime/server/files'),
    })
    addPlugin({ src: resolve('./runtime/plugin'), mode: 'all' })
    if (vitalsOn) addPlugin({ src: resolve('./runtime/vitals'), mode: 'all' })
    addImports([
      { name: 'useThemeAssets', from: resolve('./runtime/composables') },
      { name: 'useRenderedTheme', from: resolve('./runtime/composables') },
    ])

    nuxt.hook('modules:done', () => {
      const cm = (
        nuxt.options as unknown as { colorMode?: { storage?: string; storageKey?: string } }
      ).colorMode
      if (cm?.storage !== 'cookie' || cm.storageKey !== options.modeCookie)
        logger.warn(
          `The colour mode is not stored in the "${options.modeCookie}" cookie, so the server cannot render the reader's mode. List ${MODULE_NAME} before @nuxt/ui in "modules", or set colorMode.storage to "cookie" and colorMode.storageKey to "${options.modeCookie}".`,
        )
    })
  },
})

export default themeModule
