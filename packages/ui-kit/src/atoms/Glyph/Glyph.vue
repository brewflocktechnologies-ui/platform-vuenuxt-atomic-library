<script setup lang="ts">
import { computed } from 'vue'
import { GLYPHS, type Glyph, type GlyphName } from './glyphs'

defineOptions({ name: 'PGlyph' })

// A plain SVG: these drawings are not in an icon set, so there is nothing of Nuxt UI's to wrap.
const props = withDefaults(defineProps<{ name: GlyphName; size?: number | string }>(), { size: 18 })
const glyph = computed<Glyph>(() => GLYPHS[props.name])
</script>

<template>
  <svg
    :width="size"
    :height="size"
    :viewBox="glyph.viewBox"
    :fill="glyph.stroke ? 'none' : 'currentColor'"
    :stroke="glyph.stroke ? 'currentColor' : undefined"
    :stroke-width="glyph.stroke"
    stroke-linecap="round"
    stroke-linejoin="round"
    class="shrink-0"
    aria-hidden="true"
    focusable="false"
    :data-glyph="name"
  >
    <path v-for="path in glyph.paths" :key="path" :d="path" fill-rule="evenodd" />
  </svg>
</template>
