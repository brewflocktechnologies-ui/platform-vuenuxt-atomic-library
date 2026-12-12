<script setup lang="ts">
import { computed } from 'vue'
import UBadge from '@nuxt/ui/components/Badge.vue'
import { useMessages } from '../../composables/useMessages'

defineOptions({ name: 'POwnerBadge' })

const props = withDefaults(
  defineProps<{
    /** Who has the conversation: the AI, the queue, the signed-in agent, or a teammate. */
    owner: 'ai' | 'queue' | 'me' | 'teammate'
    /** Overrides the label, for example a teammate's name. The icon and colour stay. */
    name?: string
    size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  }>(),
  { name: undefined, size: undefined },
)

// Colour, icon and label together, so the owner is never shown by colour alone. The colours are the
// owner design tokens (owner.ai is info, owner.queue is warning, owner.me is success, owner.teammate is neutral).
const OWNERS = {
  ai: { color: 'info', icon: 'i-lucide-bot' },
  queue: { color: 'warning', icon: 'i-lucide-inbox' },
  me: { color: 'success', icon: 'i-lucide-user' },
  teammate: { color: 'neutral', icon: 'i-lucide-users' },
} as const

const { t } = useMessages()
const config = computed(() => OWNERS[props.owner])
const label = computed(() => props.name ?? t(`owner.${props.owner}`))
</script>

<template>
  <UBadge
    :color="config.color"
    variant="subtle"
    :icon="config.icon"
    :label="label"
    :size="size"
    :data-owner="owner"
  />
</template>
