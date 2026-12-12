<script setup lang="ts">
import { computed } from 'vue'
import UDropdownMenu from '@nuxt/ui/components/DropdownMenu.vue'
import { useMessages } from '../../composables/useMessages'
import { PButton } from '../../atoms/Button'
import { PPresenceIndicator } from '../../molecules/PresenceIndicator'
import type { PresenceStatus } from '../../types'

defineOptions({ name: 'PAgentStatusMenu' })

const props = withDefaults(defineProps<{ modelValue?: PresenceStatus }>(), { modelValue: 'online' })
const emit = defineEmits<{ 'update:modelValue': [status: PresenceStatus] }>()

const { t } = useMessages()
const STATUSES: PresenceStatus[] = ['online', 'busy', 'away', 'offline']

const items = computed(() => [
  [{ type: 'label' as const, label: t('status.label') }],
  STATUSES.map((status) => ({
    type: 'checkbox' as const,
    label: t(`presence.${status}`),
    checked: props.modelValue === status,
    // The menu closes after a choice, like any menu. A checkbox that is already on stays on.
    onUpdateChecked: () => emit('update:modelValue', status),
  })),
])
</script>

<template>
  <UDropdownMenu :items="items" :content="{ align: 'end' }">
    <PButton
      color="neutral"
      variant="ghost"
      trailing-icon="i-lucide-chevron-down"
      :aria-label="`${t('status.label')}: ${t(`presence.${modelValue}`)}`"
    >
      <PPresenceIndicator :status="modelValue" show-label />
    </PButton>
  </UDropdownMenu>
</template>
