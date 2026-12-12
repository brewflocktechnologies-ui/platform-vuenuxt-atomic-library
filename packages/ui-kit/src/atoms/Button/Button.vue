<script setup lang="ts">
import { computed, useSlots } from 'vue'
import UButton from '@nuxt/ui/components/Button.vue'

defineOptions({ name: 'PButton', inheritAttrs: false })

// No props are declared on purpose: Vue would cast absent boolean props to `false` and send them to
// Nuxt UI, which changes its output. All attributes go to UButton untouched, and the public type is
// UButton's own type (see index.ts).
const slotNames = computed(() => Object.keys(useSlots()))
</script>

<template>
  <UButton v-bind="$attrs as Record<string, unknown>">
    <template v-for="name in slotNames" :key="name" #[name]="slotData">
      <slot :name="name" v-bind="(slotData ?? {}) as Record<string, unknown>" />
    </template>
  </UButton>
</template>
