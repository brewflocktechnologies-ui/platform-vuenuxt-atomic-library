<script setup lang="ts">
import { computed, useSlots } from 'vue'
import UKbd from '@nuxt/ui/components/Kbd.vue'

defineOptions({ name: 'PKbd', inheritAttrs: false })

// No props are declared on purpose: Vue would cast absent boolean props to `false` and send them to
// Nuxt UI, which changes its output. All attributes go to UKbd untouched, and the public type is
// UKbd's own type (see index.ts).
const slotNames = computed(() => Object.keys(useSlots()))
</script>

<template>
  <UKbd v-bind="$attrs as Record<string, unknown>">
    <template v-for="slotName in slotNames" :key="slotName" #[slotName]="slotData">
      <slot :name="slotName" v-bind="(slotData ?? {}) as Record<string, unknown>" />
    </template>
  </UKbd>
</template>
