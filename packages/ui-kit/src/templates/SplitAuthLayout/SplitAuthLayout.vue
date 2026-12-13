<script setup lang="ts">
defineOptions({ name: 'PSplitAuthLayout' })

withDefaults(
  defineProps<{
    /** The card is on the left and the story on the right. */
    flipped?: boolean
    mainId?: string
  }>(),
  { flipped: false, mainId: 'main-content' },
)
</script>

<template>
  <div
    data-part="split-auth"
    class="flex min-h-full overflow-x-hidden overflow-y-auto bg-muted px-10 py-7 max-[979px]:px-4 max-[979px]:pt-20 max-[979px]:pb-6"
  >
    <div class="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
      <div
        data-part="blob-start"
        class="absolute -bottom-[180px] -left-[120px] size-[520px] rounded-full bg-primary/10"
      />
      <div
        data-part="blob-end"
        class="absolute -top-[90px] -right-20 size-[340px] rounded-full bg-secondary/10"
      />
    </div>

    <header
      class="absolute top-[22px] right-7 left-7 z-10 flex items-center justify-between max-[979px]:right-4 max-[979px]:left-4"
    >
      <slot name="brand" />
      <slot name="actions" />
    </header>

    <main
      :id="mainId"
      class="relative z-[2] m-auto h-[min(640px,calc(100vh-56px))] min-h-[540px] w-[min(1040px,100%)] shrink-0 max-[979px]:h-auto max-[979px]:min-h-0 max-[979px]:w-[min(420px,100%)]"
    >
      <!-- Narrow screens: the card alone. The story stays available to screen readers. -->
      <div
        v-if="$slots.story"
        :class="[
          'absolute top-1/2 w-[min(460px,48%)] -translate-y-1/2 transition-[left] duration-[680ms] ease-standard max-[979px]:sr-only',
          flipped ? 'left-[calc(100%-min(460px,48%))]' : 'left-0',
        ]"
        data-side="story"
      >
        <slot name="story" />
      </div>
      <div
        :class="[
          'absolute top-1/2 z-[4] w-[min(420px,46%)] -translate-y-1/2 transition-[left] duration-[680ms] ease-standard max-[979px]:static max-[979px]:w-full max-[979px]:translate-y-0',
          flipped ? 'left-0' : 'left-[calc(100%-min(420px,46%))]',
        ]"
        data-side="card"
      >
        <slot />
      </div>
    </main>
  </div>
</template>
