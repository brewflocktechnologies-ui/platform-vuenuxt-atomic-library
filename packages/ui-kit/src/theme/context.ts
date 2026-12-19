import { inject, ref, type ComputedRef, type InjectionKey, type Ref } from 'vue'

export type Density = 'comfortable' | 'compact'
export type ThemeMode = 'light' | 'dark'

/**
 * The part of a theme artefact (from `@brewflocktechnologies-ui/theme-engine`) that the kit reads. Declared here
 * so an app that installs the kit does not also install the engine.
 */
export interface ThemeArtifactLike {
  tenantId: string
  revision: string
  density?: Density
  vars: {
    shared: Record<string, string>
    light: Record<string, string>
    dark: Record<string, string>
  }
}

/**
 * A host that owns the colour mode (the Nuxt module does, through a cookie) gives the kit this, and
 * `useThemeMode` defers to it instead of using the browser's own storage.
 */
export interface ThemeModeBinding {
  /** The reader's choice: light, dark or auto (follow the system). */
  preference: Ref<'light' | 'dark' | 'auto'>
  /** What is shown. */
  resolved: ComputedRef<ThemeMode>
}

/** One per app, so on a server one per request. Nothing here is shared between apps. */
export interface ThemeState {
  /** The tenant's artefact, or null when Nuxt UI's default theme is in use. */
  artifact: Ref<ThemeArtifactLike | null>
  /** The mode the server or the cache chose. The browser's colour mode takes over after it loads. */
  mode: Ref<ThemeMode | null>
  density: Ref<Density>
  /** The primary palette name of the seed-based API (`useTenantTheme`), or null. */
  primary: Ref<string | null>
  /** Set by a host that owns the colour mode. Null in a plain Vue app. */
  modeBinding: ThemeModeBinding | null
}

export interface ThemeStateInit {
  artifact?: ThemeArtifactLike | null
  mode?: ThemeMode | null
  density?: Density
}

export const themeStateKey: InjectionKey<ThemeState> = Symbol('platform-ui-theme')

/** In the browser, the density the pre-paint script already wrote on <html>. */
function densityOnPage(): Density {
  if (typeof document === 'undefined') return 'comfortable'
  return document.documentElement.dataset.density === 'compact' ? 'compact' : 'comfortable'
}

export function createThemeState(init: ThemeStateInit = {}): ThemeState {
  return {
    artifact: ref(init.artifact ?? null),
    mode: ref(init.mode ?? null),
    density: ref(init.density ?? init.artifact?.density ?? densityOnPage()),
    primary: ref(null),
    modeBinding: null,
  }
}

/** The theme state of this app. Install the PlatformUI plugin first. */
export function useTheme(): ThemeState {
  const state = inject(themeStateKey, null)
  if (!state) {
    throw new Error(
      '[platform-ui] The theme state is missing. Install PlatformUI first: app.use(PlatformUI).',
    )
  }
  return state
}
