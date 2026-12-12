<script setup lang="ts">
import { computed, useSlots } from 'vue'
import UTextarea from '@nuxt/ui/components/Textarea.vue'

defineOptions({ name: 'PTextarea', inheritAttrs: false })

// No props are declared on purpose: Vue would cast absent boolean props to `false` and send them to
// Nuxt UI, which changes its output. All attributes go to UTextarea untouched, and the public type is
// UTextarea's own type (see index.ts).
const slotNames = computed(() => Object.keys(useSlots()))
</script>

<template>
  <UTextarea v-bind="$attrs as Record<string, unknown>">
    <template v-for="slotName in slotNames" :key="slotName" #[slotName]="slotData">
      <slot :name="slotName" v-bind="(slotData ?? {}) as Record<string, unknown>" />
    </template>
  </UTextarea>
</template>
