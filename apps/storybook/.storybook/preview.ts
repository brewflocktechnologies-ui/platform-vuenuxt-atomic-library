import type { Preview } from '@storybook/vue3-vite'
import { setup } from '@storybook/vue3-vite'
import { h } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import ui from '@nuxt/ui/vue-plugin'
import UApp from '@nuxt/ui/components/App.vue'
import {
  applyDensity,
  applyTenantTheme,
  basePrimaryPalette,
  clearTenantTheme,
  STORAGE_KEYS,
} from '@brewflocktechnologies-ui/ui-kit'
import { tenantSeeds } from '../src/tenantSeeds'
import './storybook.css'

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/:pathMatch(.*)*', component: { render: () => null } }],
})

setup((app) => {
  app.use(router)
  app.use(ui)
})

/** Applies the toolbar state to <html>, with the same functions the app uses after sign-in. */
function applyGlobals(globals: Record<string, string | undefined>) {
  const root = document.documentElement
  const mode = globals.mode === 'dark' ? 'dark' : 'light'
  root.classList.toggle('dark', mode === 'dark')
  // A story that reads the saved colour mode (the theme toggle) must agree with the toolbar.
  localStorage.setItem(STORAGE_KEYS.mode, mode)
  applyDensity(globals.density === 'compact' ? 'compact' : 'comfortable', root, false)
  root.dir = globals.dir ?? 'ltr'
  const seed = globals.tenantSeed ?? basePrimaryPalette
  root.dataset.tenantSeed = seed
  if (seed === basePrimaryPalette) clearTenantTheme(root)
  else applyTenantTheme({ primary: seed }, root)
}

const preview: Preview = {
  initialGlobals: { mode: 'light', density: 'comfortable', dir: 'ltr', tenantSeed: 'green' },
  globalTypes: {
    mode: {
      description: 'Colour mode',
      toolbar: {
        title: 'Mode',
        icon: 'mirror',
        dynamicTitle: true,
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
      },
    },
    density: {
      description: 'Density',
      toolbar: {
        title: 'Density',
        icon: 'component',
        dynamicTitle: true,
        items: [
          { value: 'comfortable', title: 'Comfortable' },
          { value: 'compact', title: 'Compact' },
        ],
      },
    },
    dir: {
      description: 'Text direction',
      toolbar: {
        title: 'Direction',
        icon: 'transfer',
        dynamicTitle: true,
        items: [
          { value: 'ltr', title: 'Left to right' },
          { value: 'rtl', title: 'Right to left' },
        ],
      },
    },
    tenantSeed: {
      description: 'Tenant primary colour',
      toolbar: {
        title: 'Tenant',
        icon: 'paintbrush',
        dynamicTitle: true,
        items: tenantSeeds.map((value) => ({ value, title: value })),
      },
    },
  },
  decorators: [
    (story, context) => {
      applyGlobals(context.globals)
      return () => h(UApp, null, { default: () => h(story()) })
    },
  ],
  parameters: {
    layout: 'padded',
    controls: { expanded: true },
    options: {
      storySort: {
        order: ['Introduction', 'Foundations', 'Components', 'Patterns', 'Content', 'Parity'],
      },
    },
    a11y: { test: 'error' },
  },
}

export default preview
