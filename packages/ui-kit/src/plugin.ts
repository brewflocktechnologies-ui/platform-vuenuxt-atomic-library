import { inject, type App, type Plugin } from 'vue'
import { components } from './components'
import { createThemeState, themeStateKey } from './theme/context'
import { defaultOptions, platformUiOptionsKey, type PlatformUIOptions } from './options'

export { platformUiOptionsKey, type PlatformUIOptions }

/** `app.use(PlatformUI, { locale, timeZone, messages })` after `app.use(router).use(ui)`. */
export const PlatformUI: Plugin<[PlatformUIOptions?]> = {
  install(app: App, options: PlatformUIOptions = {}) {
    const defaults = defaultOptions()
    app.provide(platformUiOptionsKey, {
      locale: options.locale ?? defaults.locale,
      timeZone: options.timeZone ?? defaults.timeZone,
      messages: options.messages ?? {},
    })
    // One theme state for each app. On a server each request creates its own app, so none is shared.
    // A host that already filled it for this request (the Nuxt module does) keeps its state.
    if (!app.runWithContext(() => inject(themeStateKey, null)))
      app.provide(themeStateKey, createThemeState(options.theme))
    if (options.registerComponents) {
      for (const [name, component] of Object.entries(components)) app.component(name, component)
    }
  },
}
