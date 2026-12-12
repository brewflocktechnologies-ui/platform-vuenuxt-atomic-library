<script setup lang="ts">
import { onMounted } from 'vue'
import UApp from '@nuxt/ui/components/App.vue'
import UDashboardGroup from '@nuxt/ui/components/DashboardGroup.vue'
import UDashboardSidebar from '@nuxt/ui/components/DashboardSidebar.vue'
import UDashboardSidebarToggle from '@nuxt/ui/components/DashboardSidebarToggle.vue'
import UNavigationMenu from '@nuxt/ui/components/NavigationMenu.vue'
import { mountAnnouncer } from '../../composables/useAnnouncer'
import { useMessages } from '../../composables/useMessages'
import { PAgentStatusMenu } from '../../organisms/AgentStatusMenu'
import { PConnectionBanner } from '../../molecules/ConnectionBanner'
import type { ConnectionState, NavItem, PresenceStatus } from '../../types'

defineOptions({ name: 'PAppShell' })

withDefaults(
  defineProps<{
    /** The tenant's name and logo. A dark-mode logo is optional. */
    brand?: { name: string; logoUrl?: string; logoDarkUrl?: string }
    navigation?: NavItem[]
    connection?: ConnectionState
    /** The signed-in agent's status. */
    agentStatus?: PresenceStatus
  }>(),
  { brand: undefined, navigation: () => [], connection: 'live', agentStatus: 'online' },
)

const emit = defineEmits<{ 'update:agentStatus': [status: PresenceStatus] }>()
const { t } = useMessages()

// Live regions must exist before their text changes, for screen readers to pick the change up reliably.
onMounted(mountAnnouncer)

function focusMain() {
  document.getElementById('main-content')?.focus()
}
</script>

<template>
  <!-- UApp provides toasts, tooltips and overlays to everything inside. -->
  <UApp>
    <!-- A plain link: a router link would turn "#main-content" into a navigation to "/". -->
    <a
      href="#main-content"
      class="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-default focus:px-3 focus:py-2 focus:text-sm focus:text-highlighted focus:ring-2 focus:ring-primary"
      @click.prevent="focusMain"
    >
      {{ t('shell.skip') }}
    </a>

    <UDashboardGroup>
      <UDashboardSidebar collapsible>
        <template #header>
          <slot name="brand">
            <div v-if="brand" class="flex items-center gap-2">
              <img
                v-if="brand.logoUrl"
                :src="brand.logoUrl"
                :alt="brand.name"
                class="h-8 w-auto"
                :class="{ 'dark:hidden': brand.logoDarkUrl }"
              />
              <img
                v-if="brand.logoDarkUrl"
                :src="brand.logoDarkUrl"
                :alt="brand.name"
                class="hidden h-8 w-auto dark:block"
              />
              <span v-if="!brand.logoUrl" class="text-base font-semibold text-highlighted">{{
                brand.name
              }}</span>
            </div>
          </slot>
        </template>
        <template #default>
          <UNavigationMenu
            v-if="navigation.length"
            orientation="vertical"
            :items="navigation"
            :aria-label="t('shell.navigation')"
          />
          <slot name="sidebar" />
        </template>
        <template #footer>
          <PAgentStatusMenu
            :model-value="agentStatus"
            @update:model-value="emit('update:agentStatus', $event)"
          />
        </template>
      </UDashboardSidebar>

      <main
        id="main-content"
        tabindex="-1"
        class="flex min-h-0 min-w-0 flex-1 flex-col focus:outline-none"
      >
        <PConnectionBanner :state="connection" />
        <!-- Narrow screens: the sidebar is a drawer, opened with this button. -->
        <div class="flex items-center gap-2 border-b border-default p-2 lg:hidden">
          <UDashboardSidebarToggle />
          <span v-if="brand" class="text-sm font-medium text-highlighted">{{ brand.name }}</span>
        </div>
        <div class="flex min-h-0 flex-1"><slot /></div>
      </main>
    </UDashboardGroup>
  </UApp>
</template>
