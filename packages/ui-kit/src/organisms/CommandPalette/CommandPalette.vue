<script setup lang="ts">
import { computed } from 'vue'
import UCommandPalette from '@nuxt/ui/components/CommandPalette.vue'
import UModal from '@nuxt/ui/components/Modal.vue'
import { useMessages } from '../../composables/useMessages'
import { useShortcuts } from '../../composables/useShortcuts'
import type { CommandGroup, CommandItem } from '../../types'

defineOptions({ name: 'PCommandPalette' })

const props = withDefaults(
  defineProps<{
    open?: boolean
    /** Groups, for example conversations, actions and saved replies. */
    groups: CommandGroup[]
    /** Items to show first, under "Recent". */
    recent?: CommandItem[]
  }>(),
  { open: false, recent: () => [] },
)

const emit = defineEmits<{ 'update:open': [open: boolean] }>()
const { t } = useMessages()

// Mod+K opens it from anywhere, even from a text box.
useShortcuts([
  {
    keys: 'Mod+k',
    description: t('palette.title'),
    scope: 'Global',
    allowInInput: true,
    handler: (e) => (e.preventDefault(), emit('update:open', !props.open)),
  },
])

const all = computed(() => [
  ...(props.recent.length
    ? [{ id: 'recent', label: t('palette.recent'), items: props.recent }]
    : []),
  ...props.groups,
])

// Choosing an item runs it and closes the palette.
const paletteGroups = computed(() =>
  all.value.map((g) => ({
    id: g.id,
    label: g.label,
    items: g.items.map((i) => ({
      label: i.label,
      suffix: i.suffix,
      icon: i.icon,
      kbds: i.kbds,
      onSelect: () => {
        i.onSelect()
        emit('update:open', false)
      },
    })),
  })),
)
</script>

<template>
  <UModal
    :open="open"
    :title="t('palette.title')"
    :description="t('palette.description')"
    @update:open="emit('update:open', $event)"
  >
    <template #body>
      <UCommandPalette
        :groups="paletteGroups"
        :placeholder="t('palette.placeholder')"
        icon="i-lucide-search"
        class="h-80"
      />
    </template>
  </UModal>
</template>
