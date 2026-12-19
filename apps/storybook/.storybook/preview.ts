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
import { tenantIds, tenants } from '../src/tenants'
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
  applyTenant(globals.tenant, root)
  // `tenantSeed` is kept for one release as an alias: it still works when no tenant is chosen.
  const seed =
    globals.tenant && globals.tenant !== 'baseline'
      ? basePrimaryPalette
      : (globals.tenantSeed ?? basePrimaryPalette)
  root.dataset.tenantSeed = seed
  if (seed === basePrimaryPalette) clearTenantTheme(root)
  else applyTenantTheme({ primary: seed }, root)
}

/**
 * A tenant from the toolbar, applied the way an app applies its tenant in document mode: its stylesheet in the
 * head. `baseline` applies nothing, so it is plain Nuxt UI.
 */
function applyTenant(id: string | undefined, root: HTMLElement) {
  const style =
    document.getElementById('story-tenant-theme') ??
    Object.assign(document.createElement('style'), { id: 'story-tenant-theme' })
  const tenant = id && id !== 'baseline' ? tenants[id] : undefined
  style.textContent = tenant?.css ?? ''
  if (!style.isConnected) document.head.appendChild(style)
  if (tenant) {
    root.dataset.tenant = id
    root.dataset.tenantRevision = tenant.revision
  } else {
    delete root.dataset.tenant
    delete root.dataset.tenantRevision
  }
}

const preview: Preview = {
  initialGlobals: {
    mode: 'light',
    density: 'comfortable',
    dir: 'ltr',
    tenant: 'baseline',
    tenantSeed: 'green',
  },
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
    tenant: {
      description:
        'A compiled tenant theme. The revision and the validation summary are in the menu.',
      toolbar: {
        title: 'Tenant',
        icon: 'user',
        dynamicTitle: true,
        items: tenantIds.map((value) => ({
          value,
          title:
            value === 'baseline'
              ? 'Baseline (Nuxt UI as it is)'
              : `${tenants[value]!.name} · revision ${tenants[value]!.revision.slice(0, 8)} · ${tenants[value]!.summary.mapped} mapped, ${tenants[value]!.summary.warnings} warnings`,
        })),
      },
    },
    tenantSeed: {
      description: 'Deprecated: use Tenant. A primary colour from the seed list.',
      toolbar: {
        title: 'Seed (deprecated)',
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
