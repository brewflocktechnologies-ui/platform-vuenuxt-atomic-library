<script setup lang="ts">
import { computed, useSlots } from 'vue'
import UAvatar from '@nuxt/ui/components/Avatar.vue'

defineOptions({ name: 'PAvatar', inheritAttrs: false })

// No props are declared on purpose: Vue would cast absent boolean props to `false` and send them to
// Nuxt UI, which changes its output. All attributes go to UAvatar untouched, and the public type is
// UAvatar's own type (see index.ts).
const slotNames = computed(() => Object.keys(useSlots()))
</script>

<template>
  <UAvatar v-bind="$attrs as Record<string, unknown>">
    <template v-for="slotName in slotNames" :key="slotName" #[slotName]="slotData">
      <slot :name="slotName" v-bind="(slotData ?? {}) as Record<string, unknown>" />
    </template>
  </UAvatar>
</template>
