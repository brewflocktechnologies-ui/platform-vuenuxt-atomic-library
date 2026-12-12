<script setup lang="ts">
import UButton from '@nuxt/ui/components/Button.vue'
import { PKbd } from '../../atoms/Kbd'

defineOptions({ name: 'PCannedResponseItem' })

defineProps<{
  /** Short name the agent searches for, for example "Refund policy". */
  title: string
  /** The start of the reply text. */
  preview: string
  /** A shortcut that inserts it, for example ['/', 'refund']. Shown as keys. */
  shortcut?: string[]
}>()
</script>

<template>
  <UButton variant="ghost" color="neutral" block class="justify-start gap-3 text-start">
    <span class="flex min-w-0 flex-1 flex-col">
      <span class="truncate font-medium text-highlighted">{{ title }}</span>
      <span class="truncate text-sm font-normal text-muted">{{ preview }}</span>
    </span>
    <span v-if="shortcut?.length" class="flex shrink-0 gap-1" aria-hidden="true">
      <PKbd v-for="key in shortcut" :key="key" :value="key" size="sm" />
    </span>
  </UButton>
</template>
