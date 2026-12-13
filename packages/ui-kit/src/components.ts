import type { Component } from 'vue'
import * as atoms from './atoms'
import * as molecules from './molecules'
import * as organisms from './organisms'
import * as templates from './templates'
import type { componentNames } from './resolver'

/** The registered names, for example "PButton". The resolver list is kept in step by the generator and a test. */
export type ComponentName = (typeof componentNames)[number]

/** Every kit component by its registered name. The resolver and the global registration both read this. */
// Some Nuxt UI wrappers (PTable) are generic with strict slot types that do not fit Vue's Component type.
// `satisfies` still fails the build when a registered name is missing.
export const components = {
  ...atoms,
  ...molecules,
  ...organisms,
  ...templates,
} satisfies Record<ComponentName, unknown> as unknown as Record<ComponentName, Component>
