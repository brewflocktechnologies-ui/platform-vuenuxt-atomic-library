import { safeStorage, STORAGE_KEYS } from './storage'
import { useTheme, type Density } from './context'

export type { Density }

/**
 * Layer 3 of the theme: `data-density` on the root (or on a pane such as the inbox). Does nothing on a server,
 * which writes the attribute while rendering instead.
 */
export function applyDensity(value: Density, target?: HTMLElement, persist = true): void {
  const element = target ?? (typeof document === 'undefined' ? undefined : document.documentElement)
  if (!element) return
  element.dataset.density = value
  if (persist) safeStorage.set(STORAGE_KEYS.density, value)
}

/** The density of this app. `set` writes the attribute on the page root, or on a pane you pass. */
export function useDensity() {
  const state = useTheme()
  return {
    density: state.density,
    set: (value: Density, target?: HTMLElement) => {
      applyDensity(value, target)
      if (!target) state.density.value = value
    },
  }
}
