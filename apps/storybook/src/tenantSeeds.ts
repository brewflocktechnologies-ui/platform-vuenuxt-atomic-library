/**
 * Tenant primary colours reviewers can switch to in the toolbar. `base` is Nuxt UI's default (green).
 * The same list drives the contrast CI in Step 05.
 */
export const tenantSeeds = [
  'base',
  'blue',
  'indigo',
  'violet',
  'purple',
  'pink',
  'rose',
  'red',
  'orange',
  'teal',
  'cyan',
] as const

export type TenantSeed = (typeof tenantSeeds)[number]
