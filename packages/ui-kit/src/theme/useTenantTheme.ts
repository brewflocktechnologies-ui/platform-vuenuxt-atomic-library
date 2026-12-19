import { inject, ref } from 'vue'
import {
  resolveTenantTheme,
  validateTenantSeed,
  type SeedResult,
  type TenantSeed,
} from '@brewflocktechnologies-ui/ui-tokens/theme'
import { themeStateKey } from './context'
import { safeStorage, STORAGE_KEYS } from './storage'

interface CachedTheme {
  primary: string
  cssVars: Record<string, string>
}

let warned = false
function warnOnce(name: string): void {
  if (warned || !import.meta.env?.DEV) return
  warned = true
  console.warn(
    `[platform-ui] ${name} is deprecated. Use <PThemeProvider> for a scoped theme, or the Nuxt module for a server-rendered one. It will be removed in the next major version.`,
  )
}

/** Test helper. */
export function resetThemeWarning(): void {
  warned = false
}

const root = () => (typeof document === 'undefined' ? undefined : document.documentElement)

/**
 * Layer 4 of the theme: the tenant's primary palette, written as --ui-color-primary-50..950 on :root.
 * @deprecated Use `<PThemeProvider>` for a scoped theme, or the Nuxt module for a server-rendered one.
 */
export function applyTenantTheme(seed: TenantSeed, target?: HTMLElement): SeedResult {
  warnOnce('applyTenantTheme()')
  const valid = validateTenantSeed(seed)
  if (!valid.ok) return valid
  const element = target ?? root()
  if (!element) return valid
  const theme = resolveTenantTheme(valid.seed)
  // Inline styles beat Nuxt UI's own @layer theme declarations, so no rebuild or specificity trick is needed.
  for (const [name, value] of Object.entries(theme.cssVars)) element.style.setProperty(name, value)
  const cache: CachedTheme = { primary: theme.primary, cssVars: theme.cssVars }
  safeStorage.set(STORAGE_KEYS.theme, JSON.stringify(cache))
  return valid
}

/**
 * Removes the tenant colours and the cached copy, so Nuxt UI's default primary applies again.
 * @deprecated Use `<PThemeProvider>` for a scoped theme, or the Nuxt module for a server-rendered one.
 */
export function clearTenantTheme(target?: HTMLElement): void {
  warnOnce('clearTenantTheme()')
  const element = target ?? root()
  const cached = readCachedTheme()
  if (element) {
    for (const name of cached ? Object.keys(cached.cssVars) : []) element.style.removeProperty(name)
    for (const shade of [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]) {
      element.style.removeProperty(`--ui-color-primary-${shade}`)
    }
  }
  safeStorage.remove(STORAGE_KEYS.theme)
}

export function readCachedTheme(): CachedTheme | null {
  const raw = safeStorage.get(STORAGE_KEYS.theme)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as CachedTheme
    return parsed && typeof parsed.primary === 'string' && parsed.cssVars ? parsed : null
  } catch {
    return null
  }
}

/**
 * Call after sign-in with the tenant's settings. The same validation runs on the server when it is saved.
 * @deprecated Use `<PThemeProvider>` for a scoped theme, or the Nuxt module for a server-rendered one.
 */
export function useTenantTheme() {
  warnOnce('useTenantTheme()')
  // The app's state when PlatformUI is installed. Without it, a ref of this call alone, never a shared one.
  const primary = inject(themeStateKey, null)?.primary ?? ref<string | null>(null)
  if (primary.value === null) primary.value = readCachedTheme()?.primary ?? null
  return {
    /** The applied primary palette, or null when Nuxt UI's default is in use. */
    primary,
    apply: (seed: TenantSeed): SeedResult => {
      const result = applyTenantTheme(seed)
      if (result.ok) primary.value = readCachedTheme()?.primary ?? null
      return result
    },
    clear: () => {
      clearTenantTheme()
      primary.value = null
    },
  }
}
