<script setup lang="ts">
import { computed, useSlots } from 'vue'
import USwitch from '@nuxt/ui/components/Switch.vue'

defineOptions({ name: 'PSwitch', inheritAttrs: false })

// No props are declared on purpose: Vue would cast absent boolean props to `false` and send them to
// Nuxt UI, which changes its output. All attributes go to USwitch untouched, and the public type is
// USwitch's own type (see index.ts).
const slotNames = computed(() => Object.keys(useSlots()))
</script>

<template>
  <USwitch v-bind="$attrs as Record<string, unknown>">
    <template v-for="slotName in slotNames" :key="slotName" #[slotName]="slotData">
      <slot :name="slotName" v-bind="(slotData ?? {}) as Record<string, unknown>" />
    </template>
  </USwitch>
</template>
