<script setup lang="ts">
import UAvatar from '@nuxt/ui/components/Avatar.vue'

defineOptions({ name: 'PIdentity' })

defineProps<{ name: string; detail?: string; avatarUrl?: string }>()
</script>

<template>
  <div data-part="identity" class="flex items-center gap-3">
    <!--
      Hidden from screen readers: the name is written beside it. The wrapper is needed because UAvatar
      passes extra attributes to what is inside the circle, not to the circle.
    -->
    <span data-part="avatar" aria-hidden="true" class="inline-flex shrink-0">
      <UAvatar :src="avatarUrl" :alt="name" />
    </span>
    <div>
      <strong class="block text-[14px]">{{ name }}</strong>
      <span v-if="detail" class="text-[12px] text-muted">{{ detail }}</span>
    </div>
  </div>
</template>
