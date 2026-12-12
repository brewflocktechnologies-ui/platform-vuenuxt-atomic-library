<script setup lang="ts">
import { computed, useSlots } from 'vue'
import UTooltip from '@nuxt/ui/components/Tooltip.vue'

defineOptions({ name: 'PTooltip', inheritAttrs: false })

// No props are declared on purpose: Vue would cast absent boolean props to `false` and send them to
// Nuxt UI, which changes its output. All attributes go to UTooltip untouched, and the public type is
// UTooltip's own type (see index.ts).
const slotNames = computed(() => Object.keys(useSlots()))
</script>

<template>
  <UTooltip v-bind="$attrs as Record<string, unknown>">
    <template v-for="slotName in slotNames" :key="slotName" #[slotName]="slotData">
      <slot :name="slotName" v-bind="(slotData ?? {}) as Record<string, unknown>" />
    </template>
  </UTooltip>
</template>
