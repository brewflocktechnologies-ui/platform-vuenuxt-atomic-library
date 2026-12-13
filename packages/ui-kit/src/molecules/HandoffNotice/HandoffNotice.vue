<script setup lang="ts">
defineOptions({ name: 'PHandoffNotice' })
</script>

<template>
  <div
    data-part="handoff-notice"
    class="mx-5 mb-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-default bg-muted px-3.5 py-2.5 text-[12.5px]"
  >
    <span><slot /></span>
    <!-- One action, for example "Hand to my team". -->
    <slot name="action" />
  </div>
</template>
