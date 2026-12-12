import { useToast } from '@nuxt/ui/composables'

export interface PlatformToast {
  title: string
  description?: string
  /** Nuxt UI colour. `error` toasts stay until closed. */
  color?: 'primary' | 'secondary' | 'success' | 'info' | 'warning' | 'error' | 'neutral'
  icon?: string
}

const ICONS = {
  success: 'i-lucide-circle-check',
  info: 'i-lucide-info',
  warning: 'i-lucide-triangle-alert',
  error: 'i-lucide-circle-alert',
} as const

/**
 * Toasts with safe defaults, on top of Nuxt UI's own toaster (inside <UApp>). Nuxt UI's toasts already sit in
 * a live region, so this does not announce a second time.
 */
export function usePlatformToast() {
  const toast = useToast()
  return {
    notify({ color = 'neutral', icon, ...rest }: PlatformToast) {
      return toast.add({
        ...rest,
        color,
        icon: icon ?? (color in ICONS ? ICONS[color as keyof typeof ICONS] : undefined),
        // A problem stays until it is read and closed. Anything else goes after a few seconds.
        duration: color === 'error' ? 0 : 5000,
        close: true,
      })
    },
    remove: (id: string | number) => toast.remove(String(id)),
    clear: () => toast.clear(),
  }
}
