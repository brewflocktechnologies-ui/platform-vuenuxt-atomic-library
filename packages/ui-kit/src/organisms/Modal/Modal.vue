<script setup lang="ts">
import { computed, useSlots } from 'vue'
import UModal from '@nuxt/ui/components/Modal.vue'

defineOptions({ name: 'PModal' })

// No props are declared on purpose. Vue would cast absent boolean props to `false` and send them to
// Nuxt UI, which changes its output. Attributes fall through to UModal untouched, and the public type is
// UModal's own type (see index.ts).
const slotNames = computed(() => Object.keys(useSlots()))
</script>

<template>
  <UModal v-bind="$attrs as Record<string, unknown>">
    <template v-for="slotName in slotNames" :key="slotName" #[slotName]="slotData">
      <slot :name="slotName" v-bind="(slotData ?? {}) as Record<string, unknown>" />
    </template>
  </UModal>
</template>
