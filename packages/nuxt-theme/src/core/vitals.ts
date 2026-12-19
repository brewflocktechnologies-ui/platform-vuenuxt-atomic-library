/** The three field metrics the helper reports, and the targets each is judged against (the 75th percentile). */
export const VITAL_NAMES = ['LCP', 'INP', 'CLS'] as const
export type VitalName = (typeof VITAL_NAMES)[number]
export type DeviceClass = 'phone' | 'tablet' | 'desktop'

/** Field targets: LCP and INP in milliseconds, CLS unitless. Measured on real readers, at the 75th percentile. */
export const VITAL_TARGETS: Record<VitalName, number> = { LCP: 2500, INP: 200, CLS: 0.1 }

/** What the helper sends. Nothing in it names a person or a tenant: the tenant is a salted hash. */
export interface VitalPayload {
  metric: VitalName
  value: number
  rating: 'good' | 'needs-improvement' | 'poor'
  tenant: string
  revision: string
  kitVersion?: string
  /** The route pattern, such as `/inbox/:id`, never the address a reader typed. */
  route: string
  device: DeviceClass
}

/** A route pattern is sent as the app wrote it. Without one, only the first path segment is kept. */
export function routeFamily(pattern: string | undefined, path: string): string {
  if (pattern && pattern.startsWith('/')) return pattern.slice(0, 80)
  const first = path.split(/[?#]/)[0]?.split('/').filter(Boolean)[0]
  return first ? `/${first.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40)}` : '/'
}

/** Coarse device class from the width of the window. It is a label for grouping, not a way to tell devices apart. */
export function deviceClass(width: number): DeviceClass {
  if (width < 640) return 'phone'
  return width < 1024 ? 'tablet' : 'desktop'
}

export function buildVitalPayload(
  metric: { name: string; value: number; rating: string },
  context: {
    tenant: string
    revision: string
    kitVersion?: string
    route: string
    device: DeviceClass
  },
): VitalPayload | undefined {
  if (!(VITAL_NAMES as readonly string[]).includes(metric.name)) return undefined
  if (!Number.isFinite(metric.value) || metric.value < 0) return undefined
  const rating = ['good', 'needs-improvement', 'poor'].includes(metric.rating)
    ? (metric.rating as VitalPayload['rating'])
    : 'poor'
  return {
    metric: metric.name as VitalName,
    value:
      metric.name === 'CLS' ? Math.round(metric.value * 1000) / 1000 : Math.round(metric.value),
    rating,
    tenant: context.tenant,
    revision: context.revision,
    ...(context.kitVersion && { kitVersion: context.kitVersion }),
    route: context.route,
    device: context.device,
  }
}
