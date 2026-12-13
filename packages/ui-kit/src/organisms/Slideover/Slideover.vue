<script setup lang="ts">
import { computed, useSlots } from 'vue'
import USlideover from '@nuxt/ui/components/Slideover.vue'

defineOptions({ name: 'PSlideover' })

// No props are declared on purpose. Vue would cast absent boolean props to `false` and send them to
// Nuxt UI, which changes its output. Attributes fall through to USlideover untouched, and the public type is
// USlideover's own type (see index.ts).
const slotNames = computed(() => Object.keys(useSlots()))
</script>

<template>
  <USlideover v-bind="$attrs as Record<string, unknown>">
    <template v-for="slotName in slotNames" :key="slotName" #[slotName]="slotData">
      <slot :name="slotName" v-bind="(slotData ?? {}) as Record<string, unknown>" />
    </template>
  </USlideover>
</template>
