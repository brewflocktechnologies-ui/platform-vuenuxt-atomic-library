import { ref } from 'vue'
import {
  resolveTenantTheme,
  validateTenantSeed,
  type SeedResult,
  type TenantSeed,
} from '@brewflocktechnologies-ui/ui-tokens/theme'
import { safeStorage, STORAGE_KEYS } from './storage'

interface CachedTheme {
  primary: string
  cssVars: Record<string, string>
}

const current = ref<string | null>(null)

/** Layer 4 of the theme: the tenant's primary palette, written as --ui-color-primary-50..950 on :root. */
export function applyTenantTheme(
  seed: TenantSeed,
  root: HTMLElement = document.documentElement,
): SeedResult {
  const valid = validateTenantSeed(seed)
  if (!valid.ok) return valid
  const theme = resolveTenantTheme(valid.seed)
  // Inline styles beat Nuxt UI's own @layer theme declarations, so no rebuild or specificity trick is needed.
  for (const [name, value] of Object.entries(theme.cssVars)) root.style.setProperty(name, value)
  current.value = theme.primary
  const cache: CachedTheme = { primary: theme.primary, cssVars: theme.cssVars }
  safeStorage.set(STORAGE_KEYS.theme, JSON.stringify(cache))
  return valid
}

/** Removes the tenant colours and the cached copy, so Nuxt UI's default primary applies again. */
export function clearTenantTheme(root: HTMLElement = document.documentElement): void {
  const cached = readCachedTheme()
  const names = cached ? Object.keys(cached.cssVars) : []
  for (const name of names) root.style.removeProperty(name)
  for (const shade of [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]) {
    root.style.removeProperty(`--ui-color-primary-${shade}`)
  }
  safeStorage.remove(STORAGE_KEYS.theme)
  current.value = null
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

/** Call after sign-in with the tenant's settings. The same validation runs on the server when it is saved. */
export function useTenantTheme() {
  return {
    /** The applied primary palette, or null when Nuxt UI's default is in use. */
    primary: current,
    apply: (seed: TenantSeed) => applyTenantTheme(seed),
    clear: () => clearTenantTheme(),
  }
}
