<script setup lang="ts">
import { computed, useSlots } from 'vue'
import UButton from '@nuxt/ui/components/Button.vue'

defineOptions({ name: 'PButton' })

// No props are declared on purpose. Vue would cast absent boolean props to `false`
// and send them to Nuxt UI, which changes its output. Attributes fall through to
// UButton untouched, and the public type is UButton's own type (see index.ts).
const slotNames = computed(() => Object.keys(useSlots()))
</script>

<template>
  <UButton>
    <template v-for="name in slotNames" :key="name" #[name]="slotData">
      <slot :name="name" v-bind="slotData ?? {}" />
    </template>
  </UButton>
</template>
