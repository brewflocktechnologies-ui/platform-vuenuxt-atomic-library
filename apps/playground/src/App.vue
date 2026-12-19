<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import {
  PBadge,
  PButton,
  PIconButton,
  PLink,
  PThemeProvider,
  useDensity,
  useThemeMode,
} from '@brewflocktechnologies-ui/ui-kit'
import { inLayer, layers, reviewTab } from './catalog'
import { tenantArtifact } from './tenant'

const route = useRoute()
const items = computed(() => inLayer(route.meta.layer))

const { preference, resolved } = useThemeMode()
const dark = computed(() => resolved.value === 'dark')
// `?tenant=indigo` shows every component in a tenant's colour: a scoped theme, as an app would use one.
const scope = computed(() =>
  tenantArtifact
    ? { id: 'playground-tenant', artifact: tenantArtifact, mode: resolved.value }
    : null,
)
const { density, set: setDensity } = useDensity()
const compact = computed(() => density.value === 'compact')
</script>

<template>
  <component :is="scope ? PThemeProvider : 'div'" v-bind="scope ?? {}">
    <RouterView v-if="route.meta.preview" />

    <div v-else class="min-h-screen">
      <header class="sticky top-0 z-20 border-b border-default bg-default">
        <div class="mx-auto flex max-w-screen-2xl flex-wrap items-center gap-3 px-4 py-3">
          <h1 class="me-3 text-base font-semibold text-highlighted">Platform UI components</h1>
          <nav aria-label="Component layers" class="flex flex-wrap gap-1">
            <PButton
              v-for="tab in layers"
              :key="tab.path"
              :to="tab.path"
              color="neutral"
              variant="ghost"
              active-color="primary"
              active-variant="soft"
            >
              {{ tab.label }}
              <PBadge color="neutral" variant="subtle" size="sm">
                {{ inLayer(tab.layer).length }}
              </PBadge>
            </PButton>
            <PButton
              :to="reviewTab.path"
              color="neutral"
              variant="ghost"
              active-color="primary"
              active-variant="soft"
            >
              {{ reviewTab.label }}
            </PButton>
          </nav>
          <div class="ms-auto flex gap-1">
            <PIconButton
              :label="compact ? 'Use comfortable density' : 'Use compact density'"
              :icon="compact ? 'i-lucide-rows-2' : 'i-lucide-rows-4'"
              @click="setDensity(compact ? 'comfortable' : 'compact')"
            />
            <PIconButton
              :label="dark ? 'Use light mode' : 'Use dark mode'"
              :icon="dark ? 'i-lucide-sun' : 'i-lucide-moon'"
              @click="preference = dark ? 'light' : 'dark'"
            />
          </div>
        </div>
      </header>

      <div class="mx-auto flex max-w-screen-2xl gap-8 px-4 py-6">
        <aside class="hidden w-52 shrink-0 lg:block">
          <nav aria-label="Components" class="sticky top-20 flex flex-col">
            <PLink
              v-for="c in items"
              :key="c.name"
              :to="{ path: route.path, hash: `#${c.name}` }"
              exact-hash
              class="py-1 text-sm"
            >
              {{ c.name }}
            </PLink>
          </nav>
        </aside>
        <main class="min-w-0 flex-1"><RouterView /></main>
      </div>
    </div>
  </component>
</template>
