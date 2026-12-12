import type { Preview } from '@storybook/vue3-vite'
import { setup } from '@storybook/vue3-vite'
import { h } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import ui from '@nuxt/ui/vue-plugin'
import UApp from '@nuxt/ui/components/App.vue'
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

/** Applies the toolbar state to <html>. The tenant seed is wired to useTenantTheme() in Step 05. */
function applyGlobals(globals: Record<string, string | undefined>) {
  const root = document.documentElement
  root.classList.toggle('dark', globals.mode === 'dark')
  root.dataset.density = globals.density ?? 'comfortable'
  root.dir = globals.dir ?? 'ltr'
  root.dataset.tenantSeed = globals.tenantSeed ?? 'base'
}

const preview: Preview = {
  initialGlobals: { mode: 'light', density: 'comfortable', dir: 'ltr', tenantSeed: 'base' },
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
