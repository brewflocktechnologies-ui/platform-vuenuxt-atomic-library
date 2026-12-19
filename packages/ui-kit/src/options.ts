import type { InjectionKey } from 'vue'
import type { ThemeStateInit } from './theme/context'

export interface PlatformUIOptions {
  /** Locale for dates, times and relative times, for example `en-GB`. Defaults to the browser's. */
  locale?: string
  /** IANA time zone for dates and times, for example `Europe/London`. Defaults to the browser's. */
  timeZone?: string
  /** Texts used inside kit components. English defaults are built in; pass your own to translate them. */
  messages?: Record<string, string>
  /** Register every kit component globally (`<PButton>`). Off by default: import or use the resolver instead. */
  registerComponents?: boolean
  /** The theme this app starts with. On a server, fill it from the request (the cookie), so the first render is right. */
  theme?: ThemeStateInit
}

export type ResolvedPlatformUIOptions = Required<
  Omit<PlatformUIOptions, 'registerComponents' | 'theme'>
>

export const platformUiOptionsKey: InjectionKey<ResolvedPlatformUIOptions> =
  Symbol('platform-ui-options')

/** Used when the app has not installed the PlatformUI plugin: the browser's own locale and time zone. */
export function defaultOptions(): ResolvedPlatformUIOptions {
  return {
    locale: typeof navigator === 'undefined' ? 'en' : navigator.language,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    messages: {},
  }
}
