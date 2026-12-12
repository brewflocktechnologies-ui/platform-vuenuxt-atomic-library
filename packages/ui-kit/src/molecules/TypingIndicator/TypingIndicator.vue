<script setup lang="ts">
import { computed } from 'vue'
import { useMessages } from '../../composables/useMessages'

defineOptions({ name: 'PTypingIndicator' })

const props = defineProps<{
  /** Who is typing. Without a name the text says only "Typing". */
  name?: string
}>()

// The root is a status region: it is read once when it appears, not on every animation frame.
const { t } = useMessages()
const text = computed(() =>
  props.name ? t('typing.named', { name: props.name }) : t('typing.generic'),
)
</script>

<template>
  <span role="status" class="inline-flex items-center gap-2 text-sm text-muted">
    <span aria-hidden="true" class="inline-flex items-center gap-1">
      <!-- Three dots that bounce in turn. They stand still for users who prefer reduced motion; the text carries the meaning. -->
      <span
        class="size-1.5 animate-bounce rounded-full bg-(--p-color-text-muted) motion-reduce:animate-none"
      />
      <span
        class="size-1.5 animate-bounce rounded-full bg-(--p-color-text-muted) [animation-delay:150ms] motion-reduce:animate-none"
      />
      <span
        class="size-1.5 animate-bounce rounded-full bg-(--p-color-text-muted) [animation-delay:300ms] motion-reduce:animate-none"
      />
    </span>
    <span :class="{ 'sr-only': !name }">{{ text }}</span>
  </span>
</template>
