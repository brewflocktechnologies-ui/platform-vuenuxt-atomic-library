import { ref } from 'vue'
import { safeStorage, STORAGE_KEYS } from './storage'

export type Density = 'comfortable' | 'compact'

const density = ref<Density>('comfortable')

/** Layer 3 of the theme: `data-density` on the root (or on a pane such as the inbox). */
export function applyDensity(
  value: Density,
  target: HTMLElement = document.documentElement,
  persist = true,
): void {
  target.dataset.density = value
  if (target === document.documentElement) density.value = value
  if (persist) safeStorage.set(STORAGE_KEYS.density, value)
}

export function useDensity() {
  return { density, set: (value: Density, target?: HTMLElement) => applyDensity(value, target) }
}
