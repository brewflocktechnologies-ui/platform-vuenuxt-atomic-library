import { PlatformUI } from '@brewflocktechnologies-ui/ui-kit'

// The theme module has already put this request's theme state in the app. PlatformUI keeps it.
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.use(PlatformUI)
})
