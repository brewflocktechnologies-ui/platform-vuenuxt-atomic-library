import { inject, watch, type ComputedRef, type Ref } from 'vue'
import { useColorMode, type BasicColorMode, type BasicColorSchema } from '@vueuse/core'
import { themeStateKey } from './context'
import { STORAGE_KEYS } from './storage'

export type ThemeModePreference = 'light' | 'dark' | 'auto'

/**
 * Layer 2 of the theme: the `.dark` class on <html>. It follows the OS by default (`auto`) and the agent's
 * choice is stored under the same key and values as Nuxt UI's own colour mode, so the two never disagree.
 * Save the preference per agent on the server and pass it to `preference.value` after sign-in.
 * When the app has a theme state, the mode the server chose is the first value, and later changes are copied back.
 */
export function useThemeMode(): {
  preference: Ref<BasicColorSchema>
  resolved: ComputedRef<BasicColorMode>
} {
  const state = inject(themeStateKey, null)
  // A host that owns the mode (the Nuxt module, with its cookie) is the one source of truth.
  if (state?.modeBinding)
    return { preference: state.modeBinding.preference, resolved: state.modeBinding.resolved }
  const mode = useColorMode<'light' | 'dark'>({
    attribute: 'class',
    modes: { light: 'light', dark: 'dark' },
    storageKey: STORAGE_KEYS.mode,
    initialValue: state?.mode.value ?? 'auto',
  })
  if (state) watch(mode.state, (value) => (state.mode.value = value))
  return {
    /** The agent's choice: light, dark or auto (follow the OS). */
    preference: mode.store,
    /** What is actually shown: light or dark. */
    resolved: mode.state,
  }
}
