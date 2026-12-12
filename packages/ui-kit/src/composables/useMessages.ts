import { inject } from 'vue'
import { defaultMessages, type MessageKey } from '../messages'
import { defaultOptions, platformUiOptionsKey } from '../options'

/** Replaces `{name}` placeholders with values. */
export function format(template: string, vars: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in vars ? String(vars[key]) : match,
  )
}

/** The text for a key, in the app's language when it provided one and in English otherwise. */
export function useMessages() {
  const options = inject(platformUiOptionsKey, undefined) ?? defaultOptions()
  const t = (key: MessageKey | (string & {}), vars?: Record<string, string | number>): string =>
    format(options.messages[key] ?? (defaultMessages as Record<string, string>)[key] ?? key, vars)
  return { t, locale: options.locale, timeZone: options.timeZone }
}
