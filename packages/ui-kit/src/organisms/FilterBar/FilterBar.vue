<script setup lang="ts">
import { computed, watch } from 'vue'
import UBadge from '@nuxt/ui/components/Badge.vue'
import UTabs from '@nuxt/ui/components/Tabs.vue'
import { announce } from '../../composables/useAnnouncer'
import { useMessages } from '../../composables/useMessages'
import { PButton } from '../../atoms/Button'
import { PIconButton } from '../../atoms/IconButton'
import { PSearchField } from '../../molecules/SearchField'
import type { FilterState } from '../../types'

defineOptions({ name: 'PFilterBar' })

const props = defineProps<{ modelValue: FilterState }>()
const emit = defineEmits<{ 'update:modelValue': [filters: FilterState] }>()

const { t } = useMessages()
const TABS = ['mine', 'queue', 'ai', 'all'] as const
const items = computed(() => TABS.map((value) => ({ label: t(`filter.tab.${value}`), value })))

// The tab is always one of the four, so it does not count as an "active filter". Search text and chips do.
const activeCount = computed(
  () => props.modelValue.chips.length + (props.modelValue.search.trim() ? 1 : 0),
)

const update = (patch: Partial<FilterState>) =>
  emit('update:modelValue', { ...props.modelValue, ...patch })
const clearAll = () =>
  emit('update:modelValue', { tab: props.modelValue.tab, search: '', chips: [] })

watch(activeCount, (n, before) => {
  if (n === before) return
  announce(n === 0 ? t('filter.none') : t('filter.active', { count: n }))
})
</script>

<template>
  <div class="flex flex-col gap-2" role="search" :aria-label="t('filter.label')">
    <UTabs
      :model-value="modelValue.tab"
      :items="items"
      :content="false"
      size="sm"
      class="w-full"
      @update:model-value="update({ tab: $event as FilterState['tab'] })"
    />
    <PSearchField
      :model-value="modelValue.search"
      @update:model-value="update({ search: $event })"
    />
    <ul
      v-if="modelValue.chips.length"
      class="flex flex-wrap items-center gap-2"
      :aria-label="t('filter.label')"
    >
      <li v-for="chip in modelValue.chips" :key="chip.id" class="inline-flex items-center gap-1">
        <UBadge color="neutral" variant="subtle" :label="chip.label" />
        <PIconButton
          :label="t('filter.remove', { name: chip.label })"
          icon="i-lucide-x"
          size="xs"
          @click="update({ chips: modelValue.chips.filter((c) => c.id !== chip.id) })"
        />
      </li>
      <li>
        <PButton size="xs" color="neutral" variant="link" @click="clearAll">{{
          t('filter.clearAll')
        }}</PButton>
      </li>
    </ul>
  </div>
</template>
