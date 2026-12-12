import { useColorMode } from '@vueuse/core'
import { STORAGE_KEYS } from './storage'

export type ThemeModePreference = 'light' | 'dark' | 'auto'

/**
 * Layer 2 of the theme: the `.dark` class on <html>. It follows the OS by default (`auto`) and the agent's
 * choice is stored under the same key and values as Nuxt UI's own colour mode, so the two never disagree.
 * Save the preference per agent on the server and pass it to `preference.value` after sign-in.
 */
export function useThemeMode() {
  const mode = useColorMode<'light' | 'dark'>({
    attribute: 'class',
    modes: { light: 'light', dark: 'dark' },
    storageKey: STORAGE_KEYS.mode,
    initialValue: 'auto',
  })
  return {
    /** The agent's choice: light, dark or auto (follow the OS). */
    preference: mode.store,
    /** What is actually shown: light or dark. */
    resolved: mode.state,
  }
}
