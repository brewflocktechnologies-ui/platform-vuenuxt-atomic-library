import { createApp, h } from 'vue'
import ui from '@nuxt/ui/vue-plugin'
import UApp from '@nuxt/ui/components/App.vue'
import { PlatformUI } from '@brewflocktechnologies-ui/ui-kit'
import App from './App.vue'
import { router } from './router'
import './assets/main.css'

// UApp provides tooltips, toasts and overlays. This bootstrap file is the one place an app may import it.
createApp({ render: () => h(UApp, null, { default: () => h(App) }) })
  .use(router)
  .use(ui)
  .use(PlatformUI)
  .mount('#app')
