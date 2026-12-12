<script setup lang="ts">
import UIcon from '@nuxt/ui/components/Icon.vue'

defineOptions({ name: 'PSpinner' })

withDefaults(defineProps<{ label?: string; size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' }>(), {
  label: 'Loading',
  size: 'md',
})

// Full class names, so Tailwind finds them.
const SIZE = { xs: 'size-3', sm: 'size-4', md: 'size-5', lg: 'size-6', xl: 'size-8' } as const
</script>

<template>
  <span role="status" class="inline-flex items-center">
    <!-- The same icon Nuxt UI shows in a loading button. It stops spinning when the user asks for less motion. -->
    <UIcon
      name="i-lucide-loader-circle"
      :class="[SIZE[size], 'shrink-0 animate-spin motion-reduce:animate-none']"
    />
    <span class="sr-only">{{ label }}</span>
  </span>
</template>
