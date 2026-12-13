<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import {
  PAppShell,
  PButton,
  PChatThread,
  PComposer,
  PContactPanel,
  PConversationList,
  PErrorPage,
  PFormField,
  PInboxLayout,
  PInput,
  PSettingsLayout,
  PSignInLayout,
  PSplitAuthLayout,
  PThreePaneLayout,
  PWorkspaceLayout,
  type PresenceStatus,
} from '@brewflocktechnologies-ui/ui-kit'
import { contact, conversations, messages, navigation } from '../data'

const route = useRoute()
const name = computed(() => String(route.params.name))
const status = ref<PresenceStatus>('online')
const openId = ref('c1')
const contactOpen = ref(false)
const brand = { name: 'Acme Support' }
const sections = [
  { label: 'Profile', icon: 'i-lucide-user', active: true },
  { label: 'Notifications', icon: 'i-lucide-bell' },
]
</script>

<template>
  <PAppShell
    v-if="name === 'PAppShell'"
    v-model:agent-status="status"
    :brand="brand"
    :navigation="navigation"
  >
    <p class="p-6 text-muted">Your page goes here.</p>
  </PAppShell>

  <PAppShell
    v-else-if="name === 'PInboxLayout'"
    v-model:agent-status="status"
    :brand="brand"
    :navigation="navigation"
  >
    <PInboxLayout v-model:contact-open="contactOpen" :selected="!!openId" @back="openId = ''">
      <template #list>
        <PConversationList v-model="openId" :conversations="conversations" />
      </template>
      <template #thread-header>
        <h2 class="truncate font-semibold text-highlighted">Ada Lovelace</h2>
      </template>
      <template #thread><PChatThread :messages="messages" /></template>
      <template #composer><PComposer owner="me" /></template>
      <template #contact><PContactPanel :contact="contact" /></template>
    </PInboxLayout>
  </PAppShell>

  <PAppShell
    v-else-if="name === 'PSettingsLayout'"
    v-model:agent-status="status"
    :brand="brand"
    :navigation="navigation"
  >
    <PSettingsLayout title="Profile" description="How others see you." :navigation="sections">
      <div class="flex max-w-sm flex-col gap-4">
        <PFormField label="Name"><PInput class="w-full" /></PFormField>
        <div><PButton>Save</PButton></div>
      </div>
    </PSettingsLayout>
  </PAppShell>

  <div v-else-if="name === 'PSignInLayout'" class="flex min-h-screen flex-col">
    <PSignInLayout
      :brand="brand"
      :providers="[{ label: 'Continue with Google', icon: 'i-lucide-globe' }]"
    />
  </div>

  <div v-else-if="name === 'PErrorPage'" class="flex min-h-screen flex-col">
    <PErrorPage :status="404" to="/templates" />
  </div>

  <PWorkspaceLayout v-else-if="name === 'PWorkspaceLayout'">
    <template #sidebar><p class="w-60 p-4 text-muted">Your sidebar goes here.</p></template>
    <template #topbar><p class="p-4 text-muted">Your top bar goes here.</p></template>
    <p class="p-6 text-muted">Your page goes here.</p>
  </PWorkspaceLayout>

  <div v-else-if="name === 'PSplitAuthLayout'" class="flex min-h-screen flex-col">
    <PSplitAuthLayout>
      <template #brand><p class="font-semibold">Acme Support</p></template>
      <template #story><p class="p-8 text-muted">Your pitch goes here.</p></template>
      <p class="text-muted">Your form goes here.</p>
    </PSplitAuthLayout>
  </div>

  <div v-else-if="name === 'PThreePaneLayout'" class="flex h-screen flex-col">
    <PThreePaneLayout>
      <template #filters><p class="p-4 text-muted">Filters</p></template>
      <template #list><p class="p-4 text-muted">List</p></template>
    </PThreePaneLayout>
  </div>

  <p v-else class="p-6 text-muted">There is no template called {{ name }}.</p>
</template>
