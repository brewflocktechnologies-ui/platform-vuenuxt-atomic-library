<script setup lang="ts">
defineOptions({ name: 'PBrandMark' })

withDefaults(
  defineProps<{
    /** The letter or sign in the mark. */
    mark: string
    /** The product's name. An emblem shows the mark alone. */
    name?: string
    variant?: 'lockup' | 'pill' | 'emblem'
    /** Lockup only: keeps the name for screen readers and folds it away on screen. */
    compact?: boolean
  }>(),
  { name: undefined, variant: 'lockup', compact: false },
)

const MARK = {
  lockup: 'size-[34px] rounded-lg text-[16px] font-bold',
  pill: 'size-6 rounded-full text-[12px]',
  emblem: 'size-10 rounded-full text-[18px]',
} as const
</script>

<template>
  <div
    data-part="brand"
    :data-variant="variant"
    :class="[
      variant === 'pill' &&
        'inline-flex items-center gap-2.5 rounded-full border border-default bg-default py-1.5 pr-3.5 pl-2 text-[14px] font-bold',
      variant === 'lockup' && 'flex items-center overflow-hidden',
      variant === 'emblem' && 'flex justify-center',
    ]"
  >
    <span
      data-part="brand-mark"
      aria-hidden="true"
      :class="['grid shrink-0 place-items-center bg-primary text-inverted', MARK[variant]]"
    >
      {{ mark }}
    </span>
    <span
      v-if="name && variant !== 'emblem'"
      data-part="brand-name"
      :class="
        variant === 'lockup' && [
          'text-[16px] font-bold tracking-[-0.02em] whitespace-nowrap transition-[opacity,width] duration-200 ease-standard',
          compact && 'w-0 overflow-hidden opacity-0',
        ]
      "
    >
      {{ name }}
    </span>
  </div>
</template>
