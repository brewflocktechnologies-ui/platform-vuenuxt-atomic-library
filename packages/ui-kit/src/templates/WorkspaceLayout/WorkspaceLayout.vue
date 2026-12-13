<script setup lang="ts">
defineOptions({ name: 'PWorkspaceLayout' })

// Leave the sidebar slot out on narrow screens and the page takes the full width.

withDefaults(
  defineProps<{
    /** The sidebar is folded to icons. */
    collapsed?: boolean
    /** The id of the main landmark, for a skip link. */
    mainId?: string
  }>(),
  { collapsed: false, mainId: 'main-content' },
)
</script>

<template>
  <div
    data-part="workspace"
    :class="[
      'grid h-full grid-rows-[100%] bg-muted transition-[grid-template-columns,background-color] duration-300 ease-standard',
      !$slots.sidebar
        ? 'grid-cols-[minmax(0,1fr)]'
        : collapsed
          ? 'grid-cols-[74px_minmax(0,1fr)] max-[979px]:grid-cols-[minmax(0,1fr)]'
          : 'grid-cols-[248px_minmax(0,1fr)] max-[979px]:grid-cols-[minmax(0,1fr)]',
    ]"
  >
    <slot name="sidebar" />
    <div class="flex min-h-0 min-w-0 flex-col overflow-hidden">
      <slot name="topbar" />
      <main :id="mainId" class="relative min-h-0 flex-1 overflow-hidden outline-none" tabindex="-1">
        <slot />
      </main>
    </div>
  </div>
</template>
