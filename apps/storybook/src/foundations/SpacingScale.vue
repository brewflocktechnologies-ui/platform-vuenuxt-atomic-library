<script setup lang="ts">
import { tokenDocs } from './docs'

const steps = tokenDocs.filter((t) => t.tier === 'primitive' && t.name.startsWith('space.'))
</script>

<template>
  <div class="space-y-1">
    <div v-for="t in steps" :key="t.name" class="flex items-center gap-3 text-sm">
      <div class="w-24 text-muted">{{ t.name }}</div>
      <div class="h-3 rounded-xs bg-primary" :style="{ width: String(t.light) }" />
      <div class="text-dimmed">{{ t.light }}</div>
    </div>
  </div>
</template>
