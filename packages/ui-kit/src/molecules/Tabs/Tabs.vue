<script setup lang="ts">
import { computed, useSlots } from 'vue'
import UTabs from '@nuxt/ui/components/Tabs.vue'

defineOptions({ name: 'PTabs' })

// No props are declared on purpose. Vue would cast absent boolean props to `false` and send them to
// Nuxt UI, which changes its output. Attributes fall through to UTabs untouched, and the public type is
// UTabs's own type (see index.ts).
const slotNames = computed(() => Object.keys(useSlots()))
</script>

<template>
  <UTabs v-bind="$attrs as Record<string, unknown>">
    <template v-for="slotName in slotNames" :key="slotName" #[slotName]="slotData">
      <slot :name="slotName" v-bind="(slotData ?? {}) as Record<string, unknown>" />
    </template>
  </UTabs>
</template>
