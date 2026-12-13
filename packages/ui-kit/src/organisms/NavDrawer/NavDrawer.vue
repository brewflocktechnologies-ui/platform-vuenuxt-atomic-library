<script setup lang="ts">
import UButton from '@nuxt/ui/components/Button.vue'
import USlideover from '@nuxt/ui/components/Slideover.vue'
import { useMessages } from '../../composables/useMessages'
import { PGlyph } from '../../atoms/Glyph'

defineOptions({ name: 'PNavDrawer' })

defineProps<{
  /** Names the panel, for example "Menu". */
  title: string
  description?: string
}>()
const open = defineModel<boolean>('open', { default: false })
const { t } = useMessages()
</script>

<template>
  <!--
    The button sits outside USlideover on purpose: USlideover gives `class` to the panel only when it has
    no trigger of its own, and the panel's width is set with `class`.
  -->
  <UButton
    data-part="icon-action"
    color="neutral"
    variant="ghost"
    square
    :aria-label="t('navdrawer.open')"
    aria-haspopup="dialog"
    :aria-expanded="open"
    @click="open = true"
  >
    <PGlyph name="sidebar" :size="16" />
  </UButton>
  <USlideover
    v-model:open="open"
    side="left"
    class="max-w-[264px]"
    :title="title"
    :description="description"
  >
    <template #content>
      <div data-part="nav-drawer" class="h-full"><slot /></div>
    </template>
  </USlideover>
</template>
