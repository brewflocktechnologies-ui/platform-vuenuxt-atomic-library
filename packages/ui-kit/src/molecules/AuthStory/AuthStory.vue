<script setup lang="ts">
defineOptions({ name: 'PAuthStory' })

defineProps<{
  /** The headline, one entry per line. */
  title: string[]
  lead: string
  stats?: Array<{ value: string; note: string }>
}>()
</script>

<template>
  <div data-part="auth-story">
    <h1 class="mb-3.5 text-[42px] leading-[1.12] font-bold tracking-[-0.025em]">
      <template v-for="(line, index) in title" :key="index">
        <br v-if="index" />{{ line }}
      </template>
    </h1>
    <p class="mb-[22px] text-[15px] leading-[1.55] text-muted">{{ lead }}</p>
    <ul v-if="stats?.length" class="mb-[26px] flex gap-3">
      <li
        v-for="stat in stats"
        :key="stat.value"
        data-part="stat"
        class="rounded-xl border border-default bg-default px-[18px] py-3 shadow-raised"
      >
        <strong class="mb-0.5 block text-[14px] font-bold text-primary">{{ stat.value }}</strong>
        <span class="text-[12px] text-muted">{{ stat.note }}</span>
      </li>
    </ul>
    <!-- A picture, shown in a round frame. -->
    <div
      v-if="$slots.media"
      data-part="story-media"
      class="grid size-[210px] place-items-center rounded-full border border-default bg-default shadow-overlay"
    >
      <slot name="media" />
    </div>
  </div>
</template>
