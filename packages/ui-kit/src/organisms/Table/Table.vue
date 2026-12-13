<script setup lang="ts">
import { computed, useSlots } from 'vue'
import UTable from '@nuxt/ui/components/Table.vue'

defineOptions({ name: 'PTable' })

// No props are declared on purpose. Vue would cast absent boolean props to `false` and send them to
// Nuxt UI, which changes its output. Attributes fall through to UTable untouched, and the public type is
// UTable's own type (see index.ts).
const slotNames = computed(() => Object.keys(useSlots()))
</script>

<template>
  <UTable v-bind="$attrs as Record<string, unknown>">
    <template v-for="slotName in slotNames" :key="slotName" #[slotName]="slotData">
      <slot :name="slotName" v-bind="(slotData ?? {}) as unknown as Record<string, unknown>" />
    </template>
  </UTable>
</template>
