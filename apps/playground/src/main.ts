import { createApp, h } from 'vue'
import ui from '@nuxt/ui/vue-plugin'
import UApp from '@nuxt/ui/components/App.vue'
import { PlatformUI, applyTenantTheme } from '@brewflocktechnologies-ui/ui-kit'
import App from './App.vue'
import { router } from './router'
import './assets/main.css'

// `?tenant=indigo` shows every component in a tenant's colour.
const tenant = new URLSearchParams(location.search).get('tenant')
if (tenant) applyTenantTheme({ primary: tenant })

// UApp provides tooltips, toasts and overlays. This bootstrap file is the one place an app may import it.
createApp({ render: () => h(UApp, null, { default: () => h(App) }) })
  .use(router)
  .use(ui)
  .use(PlatformUI)
  .mount('#app')
