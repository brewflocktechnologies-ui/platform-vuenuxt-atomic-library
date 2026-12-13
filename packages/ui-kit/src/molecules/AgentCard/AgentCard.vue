<script setup lang="ts">
import UBadge from '@nuxt/ui/components/Badge.vue'
import UCard from '@nuxt/ui/components/Card.vue'

defineOptions({ name: 'PAgentCard' })

defineProps<{
  name: string
  description: string
  /** The agent's state in words, for example "Active". */
  status: string
  /** A short fact, for example how many chats it handled today. */
  footnote?: string
}>()
</script>

<template>
  <UCard data-part="agent-card">
    <div class="flex h-full flex-col gap-3">
      <div class="flex">
        <UBadge data-part="status-badge" variant="soft" :label="status" />
      </div>
      <h2 class="text-[16px] font-bold">{{ name }}</h2>
      <p class="text-[13px] leading-normal text-muted">{{ description }}</p>
      <div
        class="mt-auto flex items-center justify-between gap-3 border-t border-default pt-2.5 text-[12px] text-muted"
      >
        <span>{{ footnote }}</span>
        <!-- One action, for example a "Configure" button. -->
        <slot name="action" />
      </div>
    </div>
  </UCard>
</template>
