<script setup lang="ts">
import { PEmptyState } from '../../molecules/EmptyState'

defineOptions({ name: 'PThreePaneLayout' })

// Leave the filters slot out on smaller screens and there are two panes.

defineProps<{
  /** Narrow screens: show this pane alone. */
  single?: 'list' | 'thread'
}>()
</script>

<template>
  <div v-if="single" data-part="three-pane" class="flex h-full flex-col *:min-h-0 *:flex-1">
    <slot :name="single" />
  </div>
  <div
    v-else
    data-part="three-pane"
    :class="[
      'grid h-full grid-rows-[100%]',
      $slots.filters ? 'grid-cols-[220px_300px_minmax(0,1fr)]' : 'grid-cols-[280px_minmax(0,1fr)]',
    ]"
  >
    <slot name="filters" />
    <slot name="list" />
    <slot name="thread"><PEmptyState kind="no-selection" /></slot>
  </div>
</template>
