<script setup lang="ts">
import { computed, useSlots } from 'vue'
import UAlert from '@nuxt/ui/components/Alert.vue'

defineOptions({ name: 'PAlert' })

// No props are declared on purpose. Vue would cast absent boolean props to `false` and send them to
// Nuxt UI, which changes its output. Attributes fall through to UAlert untouched, and the public type is
// UAlert's own type (see index.ts).
const slotNames = computed(() => Object.keys(useSlots()))
</script>

<template>
  <UAlert v-bind="$attrs as Record<string, unknown>">
    <template v-for="slotName in slotNames" :key="slotName" #[slotName]="slotData">
      <slot :name="slotName" v-bind="(slotData ?? {}) as Record<string, unknown>" />
    </template>
  </UAlert>
</template>
