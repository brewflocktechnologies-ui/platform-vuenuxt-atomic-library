<script setup lang="ts">
defineOptions({ name: 'PPageHeader' })

defineProps<{ title: string; description?: string }>()
</script>

<template>
  <header data-part="page-header" class="mb-6 flex flex-wrap items-start justify-between gap-4">
    <div>
      <h1 class="mb-1 text-[24px] font-bold tracking-[-0.02em]">{{ title }}</h1>
      <p v-if="description" class="text-[14px] text-muted">{{ description }}</p>
    </div>
    <div v-if="$slots.actions" class="flex flex-wrap items-center gap-2.5 max-[599px]:w-full">
      <slot name="actions" />
    </div>
  </header>
</template>
