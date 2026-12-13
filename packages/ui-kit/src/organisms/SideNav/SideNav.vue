<script setup lang="ts">
import { computed } from 'vue'
import UButton from '@nuxt/ui/components/Button.vue'
import UNavigationMenu from '@nuxt/ui/components/NavigationMenu.vue'
import { useMessages } from '../../composables/useMessages'
import { PBrandMark } from '../../atoms/BrandMark'
import { PGlyph, type GlyphName } from '../../atoms/Glyph'
import type { SideNavItem } from './types'

defineOptions({ name: 'PSideNav' })

const props = defineProps<{
  brand: { mark: string; name: string }
  items: SideNavItem[]
  /** Names the navigation for screen readers, for example "Workspace". */
  label: string
  /** A small heading above the pages. */
  sectionLabel?: string
  /** Icons only. */
  collapsed?: boolean
  /** Inside a drawer: the button closes it instead of folding the sidebar. */
  drawer?: boolean
}>()
const emit = defineEmits<{ toggle: []; close: []; select: [item: SideNavItem] }>()
const { t } = useMessages()

const links = computed(() =>
  props.items.map((item) => ({
    ...item,
    'aria-label': props.collapsed ? item.label : undefined,
    onSelect: () => emit('select', item),
  })),
)
const glyphOf = (item: unknown) => (item as { glyph: GlyphName }).glyph
</script>

<template>
  <aside
    data-part="side-nav"
    :data-collapsed="collapsed || undefined"
    class="flex h-full min-w-0 flex-col border-r border-default bg-default px-3 py-4"
    :aria-label="t('sidenav.sidebar')"
  >
    <div
      :class="[
        'flex items-center justify-between px-1.5 pt-1 pb-4',
        collapsed ? 'flex-col gap-2.5' : 'gap-2',
      ]"
    >
      <PBrandMark :mark="brand.mark" :name="brand.name" :compact="collapsed" />
      <UButton
        v-if="drawer"
        data-part="icon-action"
        color="neutral"
        variant="ghost"
        square
        :aria-label="t('sidenav.close')"
        @click="emit('close')"
      >
        ✕
      </UButton>
      <UButton
        v-else
        data-part="icon-action sidebar-toggle"
        color="neutral"
        variant="ghost"
        square
        :title="t('sidenav.toggle-hint')"
        :aria-label="t('sidenav.toggle')"
        :aria-expanded="!collapsed"
        @click="emit('toggle')"
      >
        <PGlyph name="sidebar" :size="16" />
      </UButton>
    </div>

    <div
      v-if="sectionLabel"
      aria-hidden="true"
      :class="[
        'text-[11px] font-bold tracking-[0.06em] whitespace-nowrap text-muted transition-opacity duration-200',
        collapsed ? 'h-2 overflow-hidden opacity-0' : 'px-2.5 pt-1.5 pb-2',
      ]"
    >
      {{ sectionLabel }}
    </div>
    <UNavigationMenu
      data-part="side-nav-menu"
      orientation="vertical"
      :aria-label="label"
      :items="links"
      :collapsed="collapsed"
      :tooltip="collapsed"
    >
      <template #item-leading="{ item }"><PGlyph :name="glyphOf(item)" /></template>
    </UNavigationMenu>

    <!-- Usually the account menu. Give it `mt-auto` to sit at the foot. -->
    <slot name="footer" />
  </aside>
</template>
