<script setup lang="ts">
import { computed } from 'vue'
import UButton from '@nuxt/ui/components/Button.vue'
import { useMessages } from '../../composables/useMessages'
import { PStatusDot } from '../../atoms/StatusDot'

defineOptions({ name: 'PPresenceToggle' })

const props = defineProps<{ status: 'online' | 'offline' }>()
const emit = defineEmits<{ toggle: [] }>()
const { t } = useMessages()
const word = computed(() => t(`presence.${props.status}`))
</script>

<template>
  <UButton
    data-part="presence-toggle"
    :data-status="status"
    color="neutral"
    variant="ghost"
    :class="[
      'inline-flex gap-[7px] rounded-full px-3 py-1.5 text-[12px] font-semibold',
      status === 'online' ? 'bg-primary/10 text-primary' : 'bg-elevated text-muted',
    ]"
    :aria-label="t('presence-toggle.label', { name: word })"
    @click="emit('toggle')"
  >
    <PStatusDot
      class="!size-[7px]"
      :label="word"
      :color="status === 'online' ? 'success' : 'neutral'"
      aria-hidden="true"
    />
    {{ word }}
  </UButton>
</template>
