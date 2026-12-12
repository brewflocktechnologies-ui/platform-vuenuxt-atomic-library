<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue'
import { useVirtualizer } from '@tanstack/vue-virtual'
import UButton from '@nuxt/ui/components/Button.vue'
import { useMessages } from '../../composables/useMessages'
import { useShortcuts } from '../../composables/useShortcuts'
import { PEmptyState } from '../../molecules/EmptyState'
import { PConversationListItem } from '../../molecules/ConversationListItem'
import { PSkeleton } from '../../atoms/Skeleton'
import type { ConversationSummary, PaneState } from '../../types'

defineOptions({ name: 'PConversationList' })

const props = withDefaults(
  defineProps<{
    conversations: ConversationSummary[]
    /** The id of the open conversation. */
    modelValue?: string
    state?: PaneState
    /** Accessible name of the list. */
    label?: string
    /** Used before the first measurement, and in tests that have no layout. */
    viewportHeight?: number
  }>(),
  { modelValue: undefined, state: 'ready', label: undefined, viewportHeight: 800 },
)

const emit = defineEmits<{
  'update:modelValue': [id: string]
  select: [conversation: ConversationSummary]
  retry: []
}>()

const { t } = useMessages()
const uid = useId()
const scroller = ref<HTMLElement | null>(null)
const activeIndex = ref(0)

const rows = computed(() => props.conversations)

// Only the rows in view are in the page, so thousands of conversations stay fast. Row heights are measured
// from the page, so the density tokens (4rem comfortable, 3rem compact) decide them.
const virtualizer = useVirtualizer<HTMLElement, Element>(
  computed(() => ({
    count: rows.value.length,
    getScrollElement: () => scroller.value,
    estimateSize: () => 64,
    overscan: 6,
    initialRect: { width: 400, height: props.viewportHeight },
    // Where there is no layout (tests, a hidden pane) fall back to `viewportHeight` instead of showing no rows.
    observeElementRect: (instance, cb) => {
      const el = instance.scrollElement as HTMLElement | null
      if (!el) return () => undefined
      const update = () => {
        const r = el.getBoundingClientRect()
        cb({ width: r.width || 400, height: r.height || props.viewportHeight })
      }
      update()
      if (typeof ResizeObserver === 'undefined') return () => undefined
      const observer = new ResizeObserver(update)
      observer.observe(el)
      return () => observer.disconnect()
    },
  })),
)
const items = computed(() => virtualizer.value.getVirtualItems())
const totalSize = computed(() => virtualizer.value.getTotalSize())

const rowId = (id: string) => `${uid}-row-${id}`
const activeId = computed(() =>
  rows.value[activeIndex.value] ? rowId(rows.value[activeIndex.value]!.id) : undefined,
)

// Keep the active row in step with the open conversation.
watch(
  () => [props.modelValue, rows.value],
  () => {
    const i = rows.value.findIndex((c) => c.id === props.modelValue)
    if (i >= 0) activeIndex.value = i
    else if (activeIndex.value >= rows.value.length)
      activeIndex.value = Math.max(0, rows.value.length - 1)
  },
  { immediate: true },
)

async function move(to: number) {
  if (!rows.value.length) return
  activeIndex.value = Math.min(Math.max(to, 0), rows.value.length - 1)
  virtualizer.value.scrollToIndex(activeIndex.value, { align: 'auto' })
  await nextTick()
}

function open(index: number) {
  const c = rows.value[index]
  if (!c) return
  activeIndex.value = index
  emit('update:modelValue', c.id)
  emit('select', c)
}

function onKeydown(e: KeyboardEvent) {
  const keys: Record<string, () => void> = {
    ArrowDown: () => move(activeIndex.value + 1),
    ArrowUp: () => move(activeIndex.value - 1),
    Home: () => move(0),
    End: () => move(rows.value.length - 1),
    PageDown: () => move(activeIndex.value + 10),
    PageUp: () => move(activeIndex.value - 10),
    Enter: () => open(activeIndex.value),
    ' ': () => open(activeIndex.value),
  }
  const run = keys[e.key]
  if (!run) return
  e.preventDefault()
  run()
}

// j and k move through the list from anywhere on the page, as in many mail and chat tools.
useShortcuts([
  {
    keys: 'j',
    description: 'Next conversation',
    scope: 'Conversations',
    handler: () => move(activeIndex.value + 1).then(() => open(activeIndex.value)),
  },
  {
    keys: 'k',
    description: 'Previous conversation',
    scope: 'Conversations',
    handler: () => move(activeIndex.value - 1).then(() => open(activeIndex.value)),
  },
])

defineExpose({
  focus: () => scroller.value?.focus(),
  scrollToConversation: (id: string) => move(rows.value.findIndex((c) => c.id === id)),
})
</script>

<template>
  <div class="flex h-full min-h-0 flex-col" :aria-busy="state === 'loading'" :data-state="state">
    <div v-if="state === 'loading'" class="flex flex-col gap-3 p-3" role="status">
      <span class="sr-only">{{ t('list.loading') }}</span>
      <div v-for="n in 8" :key="n" class="flex items-center gap-3" aria-hidden="true">
        <PSkeleton class="size-8 rounded-full" />
        <div class="flex flex-1 flex-col gap-2">
          <PSkeleton class="h-3.5 w-1/2" />
          <PSkeleton class="h-3 w-4/5" />
        </div>
      </div>
    </div>

    <PEmptyState v-else-if="state === 'error'" kind="error" class="flex-1">
      <template #actions>
        <UButton
          color="neutral"
          variant="outline"
          :label="t('action.retry')"
          @click="emit('retry')"
        />
      </template>
    </PEmptyState>

    <PEmptyState
      v-else-if="state === 'empty' || !rows.length"
      kind="no-conversations"
      class="flex-1"
    />

    <div
      v-else
      ref="scroller"
      role="listbox"
      tabindex="0"
      class="min-h-0 flex-1 overflow-y-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
      :aria-label="label ?? t('list.label')"
      :aria-activedescendant="activeId"
      @keydown="onKeydown"
    >
      <div class="relative w-full" :style="{ height: `${totalSize}px` }">
        <div
          v-for="item in items"
          :key="rows[item.index]!.id"
          :ref="(el) => el && virtualizer.measureElement(el as Element)"
          :data-index="item.index"
          class="absolute inset-x-0 top-0"
          :style="{ transform: `translateY(${item.start}px)` }"
        >
          <PConversationListItem
            :id="rowId(rows[item.index]!.id)"
            role="option"
            tabindex="-1"
            :aria-selected="rows[item.index]!.id === modelValue"
            :contact-name="rows[item.index]!.contactName"
            :preview="rows[item.index]!.preview"
            :last-at="rows[item.index]!.lastAt"
            :owner="rows[item.index]!.owner"
            :owner-name="rows[item.index]!.ownerName"
            :unread="rows[item.index]!.unread"
            :sla-due-at="rows[item.index]!.slaDueAt"
            :selected="rows[item.index]!.id === modelValue"
            :class="{ 'ring-2 ring-inset ring-primary': item.index === activeIndex }"
            @click="open(item.index)"
          />
        </div>
      </div>
    </div>
  </div>
</template>
