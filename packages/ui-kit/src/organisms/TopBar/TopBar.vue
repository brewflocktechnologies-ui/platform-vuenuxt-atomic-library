<script setup lang="ts">
import UBreadcrumb from '@nuxt/ui/components/Breadcrumb.vue'

defineOptions({ name: 'PTopBar' })

defineProps<{ crumbs: Array<{ label: string; to?: string }> }>()
</script>

<template>
  <header
    data-part="top-bar"
    class="flex h-[60px] shrink-0 items-center justify-between gap-3 border-b border-default bg-default px-7 max-[979px]:px-3"
  >
    <div class="flex min-w-0 items-center gap-2.5">
      <!-- Usually the menu button on narrow screens. -->
      <slot name="start" />
      <!-- Very narrow: only the page's own name, so the actions fit. -->
      <UBreadcrumb
        data-part="crumbs"
        class="max-[479px]:[&_li:nth-child(-n+2)]:hidden"
        :items="crumbs"
      >
        <template #separator>&gt;</template>
      </UBreadcrumb>
    </div>
    <div class="flex items-center gap-2.5 max-[479px]:gap-1.5">
      <slot name="actions" />
    </div>
  </header>
</template>
