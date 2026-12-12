<script setup lang="ts">
import { computed } from 'vue'
import { display, tokensWithPrefix } from './docs'

const props = defineProps<{ prefixes: string[] }>()
const rows = computed(() => tokensWithPrefix(...props.prefixes))
</script>

<template>
  <table class="w-full border-collapse text-sm">
    <thead>
      <tr class="border-b border-default text-left text-muted">
        <th class="py-2 pe-4 font-medium">Token</th>
        <th class="py-2 pe-4 font-medium">Light</th>
        <th class="py-2 pe-4 font-medium">Dark</th>
        <th class="py-2 font-medium">Use</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="t in rows" :key="t.name" class="border-b border-muted align-top">
        <td class="py-2 pe-4">
          <div class="font-medium text-highlighted">{{ t.name }}</div>
          <div class="text-xs text-muted">{{ t.cssVar }}</div>
        </td>
        <td class="py-2 pe-4 text-toned">{{ display(t.light) }}</td>
        <td class="py-2 pe-4 text-toned">{{ display(t.dark) }}</td>
        <td class="py-2 text-toned">{{ t.description }}</td>
      </tr>
    </tbody>
  </table>
</template>
