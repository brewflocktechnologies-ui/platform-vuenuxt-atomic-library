import type { ThemeHooks } from '../../types.js'

/** Used when the app gives no hooks file: no tenant, so every request gets the baseline theme. */
const hooks: ThemeHooks = {
  resolveTenant: () => null,
  themeSource: { getPointer: async () => null, getArtifact: async () => null },
}

export default hooks
