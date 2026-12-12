<script setup lang="ts">
defineOptions({ name: 'PStatusDot' })

withDefaults(
  defineProps<{
    /** What the dot means, for screen readers. A dot never carries meaning by colour alone. */
    label: string
    color?: 'primary' | 'secondary' | 'success' | 'info' | 'warning' | 'error' | 'neutral'
    size?: 'sm' | 'md' | 'lg'
  }>(),
  { color: 'neutral', size: 'md' },
)

// Full class names, so Tailwind finds them. Each colour is a design token, so it follows light, dark and the tenant theme.
const COLOR = {
  primary: 'bg-(--p-color-feedback-primary)',
  secondary: 'bg-(--p-color-feedback-secondary)',
  success: 'bg-(--p-color-feedback-success)',
  info: 'bg-(--p-color-feedback-info)',
  warning: 'bg-(--p-color-feedback-warning)',
  error: 'bg-(--p-color-feedback-error)',
  neutral: 'bg-(--p-color-feedback-neutral)',
} as const
const SIZE = { sm: 'size-1.5', md: 'size-2', lg: 'size-3' } as const
</script>

<template>
  <span
    role="img"
    :aria-label="label"
    :title="label"
    :class="['inline-block shrink-0 rounded-full', SIZE[size], COLOR[color]]"
  />
</template>
