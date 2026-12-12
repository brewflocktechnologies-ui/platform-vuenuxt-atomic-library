<script setup lang="ts">
import { computed } from 'vue'
import { tokensWithPrefix } from './docs'

const props = defineProps<{ prefixes: string[] }>()
const chain = (aliasOf: string[]) => aliasOf.map((a) => '{' + a + '}').join(' → ')
const rows = computed(() => tokensWithPrefix(...props.prefixes).filter((t) => t.type === 'color'))
</script>

<template>
  <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
    <div v-for="t in rows" :key="t.name" class="rounded-md border border-default p-3">
      <div class="mb-2 flex gap-2">
        <div class="flex-1">
          <div class="h-10 rounded-sm border border-muted" :style="{ background: t.hexLight }" />
          <div class="mt-1 text-xs text-muted">Light {{ t.hexLight }}</div>
        </div>
        <div class="flex-1">
          <div class="h-10 rounded-sm border border-muted" :style="{ background: t.hexDark }" />
          <div class="mt-1 text-xs text-muted">Dark {{ t.hexDark }}</div>
        </div>
      </div>
      <div class="text-sm font-medium text-highlighted">{{ t.name }}</div>
      <div class="text-xs text-muted">{{ t.description }}</div>
      <div v-if="t.aliasOf.length" class="mt-1 text-xs text-dimmed">
        {{ chain(t.aliasOf) }}
      </div>
    </div>
  </div>
</template>
