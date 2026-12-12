import type { App, InjectionKey, Plugin } from 'vue'
import { components } from './components'

export interface PlatformUIOptions {
  /** Locale for dates, times and relative times, for example `en-GB`. Defaults to the browser's. */
  locale?: string
  /** IANA time zone for dates and times, for example `Europe/London`. Defaults to the browser's. */
  timeZone?: string
  /** Texts used inside kit components. English defaults are built in; pass your own to translate them. */
  messages?: Record<string, string>
  /** Register every kit component globally (`<PButton>`). Off by default: import or use the resolver instead. */
  registerComponents?: boolean
}

export const platformUiOptionsKey: InjectionKey<
  Required<Omit<PlatformUIOptions, 'registerComponents'>>
> = Symbol('platform-ui-options')

/** `app.use(PlatformUI, { locale, timeZone, messages })` after `app.use(router).use(ui)`. */
export const PlatformUI: Plugin<[PlatformUIOptions?]> = {
  install(app: App, options: PlatformUIOptions = {}) {
    app.provide(platformUiOptionsKey, {
      locale: options.locale ?? (typeof navigator === 'undefined' ? 'en' : navigator.language),
      timeZone: options.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
      messages: options.messages ?? {},
    })
    if (options.registerComponents) {
      for (const [name, component] of Object.entries(components)) app.component(name, component)
    }
  },
}
