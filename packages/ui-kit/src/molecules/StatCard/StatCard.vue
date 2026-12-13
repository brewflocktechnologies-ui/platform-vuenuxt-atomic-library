<script setup lang="ts">
import UCard from '@nuxt/ui/components/Card.vue'

defineOptions({ name: 'PStatCard' })

defineProps<{ label: string; value: string | number; note?: string }>()
</script>

<template>
  <UCard data-part="stat-card">
    <p class="mb-2 text-[13px] font-medium text-muted">{{ label }}</p>
    <p class="mb-1.5 text-[30px] font-bold tracking-[-0.02em]">{{ value }}</p>
    <p v-if="note" class="text-[12px] font-semibold text-primary">{{ note }}</p>
  </UCard>
</template>
