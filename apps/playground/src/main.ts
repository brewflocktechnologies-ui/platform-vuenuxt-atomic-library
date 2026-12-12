import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import ui from '@nuxt/ui/vue-plugin'
import { PlatformUI, applyTenantTheme } from '@brewflocktechnologies-ui/ui-kit'
import App from './App.vue'
import './assets/main.css'

const router = createRouter({
  history: createWebHistory(),
  routes: [{ path: '/', component: { render: () => null } }],
})

// Normally the tenant's colour comes from the settings endpoint after sign-in. `?tenant=indigo` is for trying it.
const tenant = new URLSearchParams(location.search).get('tenant')
if (tenant) applyTenantTheme({ primary: tenant })

createApp(App).use(router).use(ui).use(PlatformUI).mount('#app')
