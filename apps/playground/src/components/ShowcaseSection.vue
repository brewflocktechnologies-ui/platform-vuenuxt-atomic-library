<script setup lang="ts">
import { computed } from 'vue'
import { PBadge } from '@brewflocktechnologies-ui/ui-kit'
import { find } from '../catalog'

const props = defineProps<{ name: string }>()
const info = computed(() => find(props.name))
</script>

<template>
  <section :id="name" :aria-labelledby="`${name}-title`" class="mb-10 scroll-mt-20">
    <header class="mb-3">
      <div class="flex flex-wrap items-center gap-2">
        <h2 :id="`${name}-title`" class="text-lg font-semibold text-highlighted">{{ name }}</h2>
        <PBadge color="neutral" variant="subtle">{{ info?.lifecycle }}</PBadge>
        <PBadge v-if="info?.wraps" color="neutral" variant="outline">wraps {{ info.wraps }}</PBadge>
      </div>
      <p class="mt-1 text-sm text-muted">{{ info?.description }}</p>
    </header>
    <div class="flex flex-col gap-4 rounded-lg border border-default p-4"><slot /></div>
  </section>
</template>
