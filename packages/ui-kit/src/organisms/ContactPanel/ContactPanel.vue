<script setup lang="ts">
import { computed, ref } from 'vue'
import UButton from '@nuxt/ui/components/Button.vue'
import UCard from '@nuxt/ui/components/Card.vue'
import UTabs from '@nuxt/ui/components/Tabs.vue'
import { useMessages } from '../../composables/useMessages'
import { PAvatar } from '../../atoms/Avatar'
import { PSkeleton } from '../../atoms/Skeleton'
import { PEmptyState } from '../../molecules/EmptyState'
import type { ContactSummary, PaneState } from '../../types'

defineOptions({ name: 'PContactPanel' })

const props = withDefaults(defineProps<{ contact?: ContactSummary; state?: PaneState }>(), {
  contact: undefined,
  state: 'ready',
})
const emit = defineEmits<{ retry: [] }>()

const { t } = useMessages()
const tab = ref('details')
const tabs = computed(() => [
  { label: t('contact.details'), value: 'details', slot: 'details' },
  { label: t('contact.history'), value: 'history', slot: 'history' },
  { label: t('contact.notes'), value: 'notes', slot: 'notes' },
])
const facts = computed(() =>
  [
    props.contact?.email ? { label: t('contact.email'), value: props.contact.email } : undefined,
    props.contact?.phone ? { label: t('contact.phone'), value: props.contact.phone } : undefined,
    ...Object.entries(props.contact?.attributes ?? {}).map(([label, value]) => ({ label, value })),
  ].filter((f): f is { label: string; value: string } => !!f),
)
</script>

<template>
  <section
    class="flex h-full min-h-0 flex-col"
    :aria-label="t('contact.label')"
    :aria-busy="state === 'loading'"
    :data-state="state"
  >
    <div v-if="state === 'loading'" role="status" class="flex flex-col gap-3 p-4">
      <span class="sr-only">{{ t('contact.loading') }}</span>
      <div aria-hidden="true" class="flex items-center gap-3">
        <PSkeleton class="size-10 rounded-full" />
        <PSkeleton class="h-4 w-32" />
      </div>
      <PSkeleton class="h-4 w-full" aria-hidden="true" />
      <PSkeleton class="h-4 w-2/3" aria-hidden="true" />
    </div>

    <PEmptyState v-else-if="state === 'error'" kind="error" class="flex-1">
      <template #actions>
        <UButton
          color="neutral"
          variant="outline"
          :label="t('action.retry')"
          @click="emit('retry')"
        />
      </template>
    </PEmptyState>

    <PEmptyState v-else-if="state === 'empty' || !contact" kind="no-selection" class="flex-1" />

    <UCard v-else variant="subtle" class="m-3">
      <template #header>
        <div class="flex items-center gap-3">
          <PAvatar :alt="contact.name" :src="contact.avatarUrl" size="lg" />
          <h2 class="text-base font-semibold text-highlighted">{{ contact.name }}</h2>
        </div>
      </template>
      <UTabs v-model="tab" :items="tabs" :content="true" size="sm" class="w-full">
        <template #details>
          <dl v-if="facts.length" class="flex flex-col gap-2 text-sm">
            <div v-for="fact in facts" :key="fact.label">
              <dt class="text-muted">{{ fact.label }}</dt>
              <dd class="break-words text-default">{{ fact.value }}</dd>
            </div>
          </dl>
          <slot name="details" :contact="contact" />
        </template>
        <template #history><slot name="history" :contact="contact" /></template>
        <template #notes><slot name="notes" :contact="contact" /></template>
      </UTabs>
    </UCard>
  </section>
</template>
