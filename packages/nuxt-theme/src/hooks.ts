import type { ThemeStore } from '@brewflocktechnologies-ui/theme-engine'
import type { ThemeHooks, ThemeSource } from './types.js'

export type { DegradedInfo, ThemeHooks, ThemePointer, ThemeSource } from './types.js'

/**
 * The file you point `platformTheme.hooks` at. It runs on the server for every request.
 *
 * ```ts
 * export default defineThemeHooks({
 *   resolveTenant: (event) => directory[getRequestHost(event)] ?? null,
 *   themeSource: myStore,
 * })
 * ```
 */
export function defineThemeHooks(hooks: ThemeHooks): ThemeHooks {
  return hooks
}

/**
 * A `ThemeSource` over a `ThemeStore` (the engine's interface, which `FileThemeStore` and a service's own store
 * implement). The pointer's newest earlier revision is the last known good one.
 */
export function themeSourceFromStore(store: ThemeStore): ThemeSource {
  const pointer = async (
    tenantId: string,
    pick: (p: { revision: string; previous: string[] }) => string | undefined,
  ) => {
    const p = await store.getPointer(tenantId)
    const revision = p && pick(p)
    return revision ? { revision } : null
  }
  return {
    getPointer: (tenantId) => pointer(tenantId, (p) => p.revision),
    getLastKnownGood: (tenantId) => pointer(tenantId, (p) => p.previous[0]),
    getArtifact: (tenantId, revision) => store.getArtifact(tenantId, revision),
    getAsset: (tenantId, revision, path) => store.getAsset(tenantId, revision, path),
  }
}
