<script setup lang="ts">
import { computed, useSlots } from 'vue'
import UIcon from '@nuxt/ui/components/Icon.vue'

defineOptions({ name: 'PIcon', inheritAttrs: false })

// No props are declared on purpose: Vue would cast absent boolean props to `false` and send them to
// Nuxt UI, which changes its output. All attributes go to UIcon untouched, and the public type is
// UIcon's own type (see index.ts).
const slotNames = computed(() => Object.keys(useSlots()))
</script>

<template>
  <UIcon v-bind="$attrs as unknown as { name: string }">
    <template v-for="slotName in slotNames" :key="slotName" #[slotName]="slotData">
      <slot :name="slotName" v-bind="(slotData ?? {}) as Record<string, unknown>" />
    </template>
  </UIcon>
</template>
