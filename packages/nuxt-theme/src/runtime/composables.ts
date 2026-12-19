import { useState } from '#imports'
import type { PublicTheme } from '../types.js'

/** Addresses of this tenant's stored files, for the page to show. Empty for the baseline. */
export function useThemeAssets(): { logoUrl?: string; logoDarkUrl?: string; faviconUrl?: string } {
  const t = useState<PublicTheme | null>('platform-theme').value
  return { logoUrl: t?.assets.logo, logoDarkUrl: t?.assets.logoDark, faviconUrl: t?.assets.favicon }
}

/** Which tenant and revision this page was rendered for, and where the theme came from. */
export function useRenderedTheme(): Pick<
  PublicTheme,
  'tenantId' | 'name' | 'revision' | 'mode' | 'origin'
> {
  const t = useState<PublicTheme | null>('platform-theme').value
  return {
    tenantId: t?.tenantId ?? null,
    name: t?.name ?? null,
    revision: t?.revision ?? null,
    mode: t?.mode ?? 'light',
    origin: t?.origin ?? 'baseline',
  }
}
