<script setup lang="ts">
import { ref } from 'vue'
import UBadge from '@nuxt/ui/components/Badge.vue'
import UButton from '@nuxt/ui/components/Button.vue'
import UEmpty from '@nuxt/ui/components/Empty.vue'
import UInput from '@nuxt/ui/components/Input.vue'
import UPopover from '@nuxt/ui/components/Popover.vue'
import { useMessages } from '../../composables/useMessages'
import type { QueueItem } from './types'

defineOptions({ name: 'PConversationQueue' })

defineProps<{
  /** The name of what is listed, for example the chosen filter. */
  title: string
  /** How many the title holds, whatever the search box says. */
  count: number
  items: QueueItem[]
  selectedId?: string
  /** Why nothing is listed. */
  emptyText: string
  /** With a `filters` slot: the pane's heading, shown above the list with a filters button. */
  heading?: string
}>()
const search = defineModel<string>('search', { default: '' })
const sort = defineModel<'newest' | 'oldest'>('sort', { default: 'newest' })
const { t } = useMessages()

const filtersOpen = ref(false)
const closeFilters = () => (filtersOpen.value = false)
</script>

<template>
  <div
    data-part="conversation-queue"
    class="flex min-h-0 min-w-0 flex-col overflow-hidden border-r border-default bg-default"
  >
    <div
      v-if="$slots.filters"
      class="flex shrink-0 items-center justify-between border-b border-default bg-default px-3.5 py-3"
    >
      <h1 class="text-[18px] font-bold">{{ heading }}</h1>
      <UPopover v-model:open="filtersOpen" :content="{ align: 'end' }">
        <UButton
          data-part="secondary-action filters-action"
          color="neutral"
          variant="outline"
          :label="t('queue.filters')"
        />
        <template #content>
          <div data-part="filter-panel" class="w-60 overflow-hidden rounded-xl">
            <!-- `close` shuts the panel, usually once a filter is chosen. -->
            <slot name="filters" :close="closeFilters" />
          </div>
        </template>
      </UPopover>
    </div>

    <div class="flex flex-col gap-2.5 border-b border-default p-3.5">
      <div class="flex items-center justify-between text-[13px]">
        <h2 class="text-[13px] font-bold">{{ title }} ({{ count }})</h2>
        <UButton
          data-part="link-action muted-action sort-action"
          variant="link"
          color="neutral"
          @click="sort = sort === 'newest' ? 'oldest' : 'newest'"
        >
          {{ t(`queue.${sort}`) }} ▾
          <span class="sr-only">, {{ t('queue.change-sort') }}</span>
        </UButton>
      </div>
      <UInput
        v-model="search"
        data-part="queue-search"
        class="w-full"
        type="search"
        name="customer-search"
        autocomplete="off"
        :placeholder="t('queue.search-hint')"
        :aria-label="t('queue.search')"
      />
    </div>

    <UEmpty v-if="!items.length" variant="naked" size="sm" :description="emptyText" />
    <ul v-else class="min-h-0 flex-1 overflow-y-auto" :aria-label="t('queue.list')">
      <li v-for="item in items" :key="item.id">
        <UButton
          data-part="queue-item"
          color="neutral"
          variant="ghost"
          :to="item.to"
          :aria-current="item.id === selectedId ? 'true' : undefined"
          :class="[
            'block w-full rounded-none border-b border-default px-4 py-3.5 text-left text-[16px] leading-[normal] font-normal text-default',
            item.id === selectedId && 'border-l-[3px] border-l-primary bg-muted',
          ]"
        >
          <span class="mb-1 flex justify-between gap-2 text-[13px]">
            <strong>{{ item.name }}</strong>
            <span class="text-muted">{{ item.age }}</span>
          </span>
          <span class="mb-1.5 block truncate text-[12px] text-muted">{{ item.preview }}</span>
          <UBadge
            data-part="status-badge queue-status"
            class="inline"
            variant="soft"
            :color="item.tone ?? 'primary'"
            :data-tone="item.tone ?? 'primary'"
            :data-strong="item.strong || undefined"
            :label="item.status"
          />
        </UButton>
      </li>
    </ul>
  </div>
</template>
