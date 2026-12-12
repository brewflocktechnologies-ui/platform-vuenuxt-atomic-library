<script setup lang="ts">
import UButton from '@nuxt/ui/components/Button.vue'
import UTooltip from '@nuxt/ui/components/Tooltip.vue'

defineOptions({ name: 'PIconButton', inheritAttrs: false })

// `label` and `icon` are strings, so Vue adds no boolean casting. Every other UButton prop arrives as an
// attribute and goes straight to UButton.
const props = defineProps<{ label: string; icon: string }>()
</script>

<template>
  <UTooltip :text="props.label">
    <UButton
      color="neutral"
      variant="ghost"
      v-bind="$attrs"
      :icon="props.icon"
      :aria-label="props.label"
      square
    />
  </UTooltip>
</template>
