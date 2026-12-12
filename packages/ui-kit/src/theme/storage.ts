/** localStorage that never throws (private windows, blocked storage, thumbnails). */
export const safeStorage = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  },
  set(key: string, value: string): void {
    try {
      localStorage.setItem(key, value)
    } catch {
      /* the theme still applies for this page view */
    }
  },
  remove(key: string): void {
    try {
      localStorage.removeItem(key)
    } catch {
      /* ignore */
    }
  },
}

/** Keys shared with the pre-paint script. Only colours and display preferences: no personal data. */
export const STORAGE_KEYS = {
  theme: 'p-theme',
  density: 'p-density',
  /** Same key and values as Nuxt UI's own colour mode (`useDark` from VueUse): dark, light or auto. */
  mode: 'vueuse-color-scheme',
} as const
