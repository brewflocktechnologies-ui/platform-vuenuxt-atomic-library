<script setup lang="ts">
import { computed, ref } from 'vue'
import { useMediaQuery } from '@vueuse/core'
import UDashboardPanel from '@nuxt/ui/components/DashboardPanel.vue'
import USlideover from '@nuxt/ui/components/Slideover.vue'
import { useMessages } from '../../composables/useMessages'
import { useShortcuts } from '../../composables/useShortcuts'
import { PIconButton } from '../../atoms/IconButton'

defineOptions({ name: 'PInboxLayout' })

const props = withDefaults(
  defineProps<{
    /** A conversation is open. On a narrow screen this switches from the list to the conversation. */
    selected?: boolean
    /** The contact panel as a slide-over, when there is not room for three panes. */
    contactOpen?: boolean
    /** Pane widths can be dragged with the mouse. */
    resizable?: boolean
  }>(),
  { selected: false, contactOpen: false, resizable: true },
)

const emit = defineEmits<{ back: []; 'update:contactOpen': [open: boolean] }>()
const { t } = useMessages()

// Three panes from 1280 px, two from 768 px (the contact panel slides in), one below that.
const threePanes = useMediaQuery('(min-width: 1280px)')
const twoPanes = useMediaQuery('(min-width: 768px)')
const showList = computed(() => twoPanes.value || !props.selected)
const showThread = computed(() => twoPanes.value || props.selected)
const slideover = computed(() => !threePanes.value)

// Template refs: the names match the `ref` attributes below.
const list = ref<HTMLElement | null>(null)
const thread = ref<HTMLElement | null>(null)
const contact = ref<HTMLElement | null>(null)
const panes = { list, thread, contact }
const focusPane = (name: keyof typeof panes) => () => panes[name].value?.focus()

// Alt+1, Alt+2 and Alt+3 jump between the panes. The shortcut sheet lists them.
useShortcuts([
  {
    keys: 'Alt+1',
    description: t('inbox.pane.list'),
    scope: 'Panes',
    allowInInput: true,
    handler: (e) => (e.preventDefault(), focusPane('list')()),
  },
  {
    keys: 'Alt+2',
    description: t('inbox.pane.thread'),
    scope: 'Panes',
    allowInInput: true,
    handler: (e) => (e.preventDefault(), focusPane('thread')()),
  },
  {
    keys: 'Alt+3',
    description: t('inbox.pane.contact'),
    scope: 'Panes',
    allowInInput: true,
    handler: (e) => (e.preventDefault(), focusPane('contact')()),
  },
])
</script>

<template>
  <UDashboardPanel
    v-if="showList"
    id="inbox-list"
    :resizable="resizable && twoPanes"
    :default-size="threePanes ? 24 : 36"
    :min-size="20"
    :max-size="45"
  >
    <section
      ref="list"
      tabindex="-1"
      class="flex h-full min-h-0 flex-col focus:outline-none"
      :aria-label="t('inbox.list')"
    >
      <header v-if="$slots['list-header']" class="border-b border-default p-3">
        <slot name="list-header" />
      </header>
      <div class="min-h-0 flex-1"><slot name="list" /></div>
    </section>
  </UDashboardPanel>

  <UDashboardPanel v-if="showThread" id="inbox-thread" :default-size="threePanes ? 50 : 64">
    <section
      ref="thread"
      tabindex="-1"
      class="flex h-full min-h-0 flex-col focus:outline-none"
      :aria-label="t('inbox.thread')"
    >
      <header class="flex items-center gap-2 border-b border-default p-3">
        <PIconButton
          v-if="!twoPanes"
          :label="t('inbox.back')"
          icon="i-lucide-arrow-left"
          @click="emit('back')"
        />
        <div class="min-w-0 flex-1"><slot name="thread-header" /></div>
        <PIconButton
          v-if="slideover && $slots.contact"
          :label="t('inbox.showContact')"
          icon="i-lucide-user-round"
          @click="emit('update:contactOpen', true)"
        />
      </header>
      <div class="min-h-0 flex-1"><slot name="thread" /></div>
      <div v-if="$slots.composer" class="border-t border-default p-3"><slot name="composer" /></div>
    </section>
  </UDashboardPanel>

  <UDashboardPanel
    v-if="threePanes && $slots.contact"
    id="inbox-contact"
    :default-size="26"
    :min-size="20"
    :max-size="35"
  >
    <section
      ref="contact"
      tabindex="-1"
      class="h-full min-h-0 focus:outline-none"
      :aria-label="t('inbox.contact')"
    >
      <slot name="contact" />
    </section>
  </UDashboardPanel>

  <USlideover
    v-if="slideover && $slots.contact"
    :open="contactOpen"
    :title="t('inbox.contact')"
    :description="t('inbox.contact')"
    @update:open="emit('update:contactOpen', $event)"
  >
    <template #body><slot name="contact" /></template>
  </USlideover>
</template>
