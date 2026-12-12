/** Limits for tenant logos and favicons, checked on upload (browser) and again on the server. */
export const LOGO_LIMITS = {
  formats: ['image/svg+xml', 'image/png', 'image/webp'],
  maxBytes: 512 * 1024,
} as const

export const FAVICON_LIMITS = {
  formats: ['image/svg+xml', 'image/png', 'image/x-icon', 'image/vnd.microsoft.icon'],
  maxBytes: 128 * 1024,
} as const

export type BrandingCheck = { ok: true } | { ok: false; reason: string }

export function validateBrandingFile(
  file: { type: string; size: number },
  limits: { formats: readonly string[]; maxBytes: number },
  label = 'Image',
): BrandingCheck {
  if (!limits.formats.includes(file.type)) {
    return { ok: false, reason: `${label} must be one of: ${limits.formats.join(', ')}.` }
  }
  if (file.size > limits.maxBytes) {
    return {
      ok: false,
      reason: `${label} must be ${Math.round(limits.maxBytes / 1024)} KB or smaller.`,
    }
  }
  return { ok: true }
}

export interface TenantBranding {
  name: string
  logoUrl?: string
  /** Optional logo for dark mode. */
  logoDarkUrl?: string
  faviconUrl?: string
}

/** Points the browser tab icon at the tenant's favicon. */
export function applyFavicon(url: string, doc: Document = document): void {
  let link = doc.querySelector<HTMLLinkElement>('link[rel~="icon"]')
  if (!link) {
    link = doc.createElement('link')
    link.rel = 'icon'
    doc.head.appendChild(link)
  }
  link.href = url
}
