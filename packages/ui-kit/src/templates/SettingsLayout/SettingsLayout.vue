<script setup lang="ts">
import { useId } from 'vue'
import UDashboardPanel from '@nuxt/ui/components/DashboardPanel.vue'
import UNavigationMenu from '@nuxt/ui/components/NavigationMenu.vue'
import { useMessages } from '../../composables/useMessages'

defineOptions({ name: 'PSettingsLayout' })

withDefaults(
  defineProps<{
    title: string
    description?: string
    /** Settings sections for the side navigation. */
    navigation?: Array<{ label: string; icon?: string; to?: string; active?: boolean }>
  }>(),
  { description: undefined, navigation: () => [] },
)

const { t } = useMessages()
const heading = useId()
</script>

<template>
  <UDashboardPanel id="settings">
    <div class="flex h-full min-h-0 flex-col md:flex-row">
      <nav
        v-if="navigation.length"
        :aria-label="t('settings.navigation')"
        class="shrink-0 border-b border-default p-3 md:w-56 md:border-e md:border-b-0"
      >
        <UNavigationMenu orientation="vertical" :items="navigation" />
      </nav>
      <section :aria-labelledby="heading" class="min-h-0 min-w-0 flex-1 overflow-y-auto p-6">
        <header class="mb-6">
          <h1 :id="heading" class="text-xl font-semibold text-highlighted">{{ title }}</h1>
          <p v-if="description" class="mt-1 text-sm text-muted">{{ description }}</p>
        </header>
        <slot />
      </section>
    </div>
  </UDashboardPanel>
</template>
