<script setup lang="ts">
import UButton from '@nuxt/ui/components/Button.vue'
import { useMessages } from '../../composables/useMessages'
import type { InboxFilterGroup } from './types'

defineOptions({ name: 'PInboxFilters' })

defineProps<{
  groups: InboxFilterGroup[]
  /** The pane's heading. Leave it out inside a popover that already has one. */
  heading?: string
}>()
const selected = defineModel<string>({ required: true })
const { t } = useMessages()
</script>

<template>
  <div
    data-part="inbox-filters"
    class="min-h-0 overflow-y-auto border-r border-default bg-muted px-3 py-[18px]"
  >
    <h1 v-if="heading" class="px-2 pb-3 text-[16px] font-bold">{{ heading }}</h1>
    <div
      v-for="(group, index) in groups"
      :key="index"
      role="group"
      :aria-label="group.label ?? t('inbox-filters.conversations')"
    >
      <p
        v-if="group.label"
        class="px-2 pt-3.5 pb-1.5 text-[11px] font-bold tracking-[0.05em] text-muted"
        aria-hidden="true"
      >
        {{ group.label }}
      </p>
      <UButton
        v-for="row in group.rows"
        :key="row.id"
        data-part="filter-row"
        color="neutral"
        variant="ghost"
        :class="[
          'flex w-full justify-between rounded-md px-2.5 py-2 text-[13px]',
          selected === row.id
            ? 'bg-primary/10 font-semibold text-primary'
            : 'font-normal text-muted',
        ]"
        :aria-pressed="selected === row.id"
        @click="selected = row.id"
      >
        <span>{{ row.label }}</span>
        <component :is="row.strong ? 'strong' : 'span'" :class="row.strong && 'font-bold'">
          {{ row.count ?? '' }}
        </component>
      </UButton>
    </div>
  </div>
</template>
