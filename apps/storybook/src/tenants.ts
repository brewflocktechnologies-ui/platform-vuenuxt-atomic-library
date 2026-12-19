/** The compiled demo tenants (made by `pnpm tenants`). `baseline` has no entry: it applies nothing. */
import generated from './generated/tenants.json'

export interface StoryTenant {
  name: string
  revision: string
  density: 'comfortable' | 'compact'
  css: string
  summary: { mapped: number; defaulted: number; warnings: number }
}

export const tenants = generated.tenants as Record<string, StoryTenant>
export const tenantIds = ['baseline', ...Object.keys(tenants)] as const
export type TenantId = (typeof tenantIds)[number]
