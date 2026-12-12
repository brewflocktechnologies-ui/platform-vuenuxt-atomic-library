<script setup lang="ts">
import { tokensWithPrefix } from './docs'

const styles = tokensWithPrefix('text').filter((t) => t.type === 'typography')
const css = (t: (typeof styles)[number]) => {
  const v = t.light as Record<string, string>
  return {
    fontSize: v.fontSize,
    lineHeight: v.lineHeight,
    fontWeight: v.fontWeight,
    letterSpacing: v.letterSpacing,
  }
}
</script>

<template>
  <div class="space-y-4">
    <div v-for="t in styles" :key="t.name" class="border-b border-muted pb-3">
      <div class="mb-1 text-xs text-muted">{{ t.name }} · {{ t.cssVar }}-*</div>
      <div class="text-highlighted" :style="css(t)">
        The quick brown fox jumps over the lazy dog
      </div>
      <div class="mt-1 text-xs text-dimmed">{{ Object.values(t.light).slice(1).join(' / ') }}</div>
    </div>
  </div>
</template>
