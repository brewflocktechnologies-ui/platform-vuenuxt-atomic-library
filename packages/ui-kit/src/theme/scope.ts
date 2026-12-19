import { inject, type InjectionKey } from 'vue'
import type { Density, ThemeArtifactLike, ThemeMode } from './context'

/** What a PThemeProvider tells everything inside it. */
export interface ThemeScope {
  id: string
  artifact: ThemeArtifactLike
  mode: ThemeMode
  density: Density
}

export const themeScopeKey: InjectionKey<ThemeScope> = Symbol('platform-ui-theme-scope')

/** The nearest PThemeProvider above this component, or null when there is none. */
export function useThemeScope(): ThemeScope | null {
  return inject(themeScopeKey, null)
}

/**
 * The same patterns the engine's compiler allows (`assertSafeVars` in theme-engine). The provider checks them
 * again, because an artefact reaches the browser as data and a style attribute must never carry anything else.
 */
const SAFE_NAME = /^--(?:ui|font)-[a-z0-9-]+$/
const SAFE_VALUE = [
  /^oklch\(\d(?:\.\d+)? \d(?:\.\d+)? \d{1,3}(?:\.\d+)?\)$/,
  /^-?\d+(?:\.\d+)?(?:px|rem)$/,
  /^var\(--ui-color-[a-z]+-\d{2,3}\)$/,
  /^(?:"[A-Za-z0-9 _-]+"|[A-Za-z0-9_-]+)(?:, (?:"[A-Za-z0-9 _-]+"|[A-Za-z0-9_-]+))*$/,
]

export const isSafeThemeVar = (name: string, value: unknown): boolean =>
  SAFE_NAME.test(name) && typeof value === 'string' && SAFE_VALUE.some((r) => r.test(value))

/** Scope ids end up in an attribute and a selector, so they are limited the way the engine limits tenant ids. */
export const SCOPE_ID = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/

/** The custom properties for one mode: the shared ones, then the mode's own. Unsafe entries are left out. */
export function scopeVars(
  artifact: ThemeArtifactLike,
  mode: ThemeMode,
): { vars: Record<string, string>; dropped: string[] } {
  const vars: Record<string, string> = {}
  const dropped: string[] = []
  for (const group of [artifact.vars.shared, artifact.vars[mode]]) {
    for (const [name, value] of Object.entries(group ?? {})) {
      if (isSafeThemeVar(name, value)) vars[name] = value
      else dropped.push(name)
    }
  }
  return { vars, dropped }
}

/** Why an artefact cannot be used, or null. Only what the provider needs: it is not the engine's schema. */
export function artifactProblem(a: unknown): string | null {
  if (!a || typeof a !== 'object') return 'it is not an object'
  const x = a as Partial<ThemeArtifactLike>
  if (typeof x.tenantId !== 'string' || !x.tenantId) return 'it has no tenantId'
  if (typeof x.revision !== 'string' || !/^[0-9a-f]{16}$/.test(x.revision))
    return 'its revision is not 16 hex characters'
  if (!x.vars || typeof x.vars !== 'object') return 'it has no vars'
  for (const k of ['shared', 'light', 'dark'] as const)
    if (!x.vars[k] || typeof x.vars[k] !== 'object') return `vars.${k} is missing`
  return null
}
