import type { ThemeHooks } from './types.js'

export type { DegradedInfo, ThemeHooks, ThemePointer, ThemeSource } from './types.js'

/**
 * The file you point `platformTheme.hooks` at. It runs on the server for every request.
 *
 * ```ts
 * export default defineThemeHooks({
 *   resolveTenant: (event) => directory[getRequestHost(event)] ?? null,
 *   themeSource: myStore,
 * })
 * ```
 */
export function defineThemeHooks(hooks: ThemeHooks): ThemeHooks {
  return hooks
}
