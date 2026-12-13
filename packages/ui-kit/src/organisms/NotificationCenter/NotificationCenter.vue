<script setup lang="ts">
import { computed, ref } from 'vue'
import UButton from '@nuxt/ui/components/Button.vue'
import UEmpty from '@nuxt/ui/components/Empty.vue'
import UPopover from '@nuxt/ui/components/Popover.vue'
import USkeleton from '@nuxt/ui/components/Skeleton.vue'
import UTabs from '@nuxt/ui/components/Tabs.vue'
import { useMessages } from '../../composables/useMessages'
import { PGlyph } from '../../atoms/Glyph'
import { PStatusDot } from '../../atoms/StatusDot'
import type { PaneState } from '../../types'
import type { NotificationEntry } from './types'

defineOptions({ name: 'PNotificationCenter' })

const props = withDefaults(defineProps<{ items: NotificationEntry[]; state?: PaneState }>(), {
  state: 'ready',
})
const emit = defineEmits<{ markAllRead: []; clearAll: []; retry: [] }>()
const open = defineModel<boolean>('open', { default: false })
const { t } = useMessages()

const tab = ref('all')
const tabs = computed(() => [
  { label: t('notifications.all'), value: 'all' },
  { label: t('notifications.unread'), value: 'unread' },
])
const hasUnread = computed(() => props.items.some((n) => n.unread))
const shown = computed(() => props.items.filter((n) => tab.value === 'all' || n.unread))
</script>

<template>
  <UPopover v-model:open="open" :content="{ align: 'end', alignOffset: -12, sideOffset: 21 }">
    <UButton
      data-part="icon-action"
      class="relative"
      color="neutral"
      variant="ghost"
      square
      :title="t('notifications.title')"
      :aria-label="t(hasUnread ? 'notifications.title-unread' : 'notifications.title')"
    >
      <PGlyph name="bell" :size="16" />
      <PStatusDot
        v-if="hasUnread"
        class="absolute top-1.5 right-1.5 !size-[7px]"
        color="primary"
        :label="t('notifications.unread')"
        aria-hidden="true"
      />
    </UButton>

    <template #content>
      <section
        data-part="notification-panel"
        class="flex max-h-[calc(100vh-92px)] w-[min(378px,calc(100vw-32px))] flex-col"
        :aria-label="t('notifications.title')"
      >
        <header class="flex items-center justify-between border-b border-default px-[18px] py-4">
          <strong>{{ t('notifications.title') }}</strong>
          <UButton
            data-part="icon-action close-action"
            color="neutral"
            variant="ghost"
            square
            :aria-label="t('notifications.close')"
            @click="open = false"
          >
            ✕
          </UButton>
        </header>
        <div
          class="flex items-center justify-between border-b border-default px-[18px] py-2.5 text-[12px]"
        >
          <UTabs v-model="tab" data-part="segmented" :items="tabs" :content="false" />
          <div class="flex gap-2.5">
            <UButton
              data-part="link-action"
              variant="link"
              :label="t('notifications.mark-all-read')"
              @click="emit('markAllRead')"
            />
            <UButton
              data-part="link-action muted-action"
              variant="link"
              color="neutral"
              :label="t('notifications.clear-all')"
              @click="emit('clearAll')"
            />
          </div>
        </div>
        <div v-if="state === 'loading'" class="flex flex-col gap-2 p-3" role="status">
          <span class="sr-only">{{ t('notifications.loading') }}</span>
          <USkeleton v-for="n in 3" :key="n" class="h-14 w-full" />
        </div>
        <UEmpty
          v-else-if="state === 'error'"
          variant="naked"
          size="sm"
          :description="t('notifications.error')"
        >
          <template #actions>
            <UButton
              data-part="link-action"
              variant="link"
              :label="t('action.retry')"
              @click="emit('retry')"
            />
          </template>
        </UEmpty>
        <UEmpty
          v-else-if="!shown.length"
          variant="naked"
          size="sm"
          :description="t(items.length ? 'notifications.no-unread' : 'notifications.caught-up')"
        />
        <ul v-else class="flex flex-col gap-2 overflow-y-auto p-3">
          <li
            v-for="item in shown"
            :key="item.id"
            data-part="notification"
            :data-unread="item.unread || undefined"
            :class="[
              'rounded-lg border bg-muted p-3',
              item.unread ? 'border-primary/25' : 'border-transparent',
            ]"
          >
            <strong class="mb-[3px] block text-[13px]">{{ item.title }}</strong>
            <span class="text-[11.5px] text-muted">
              {{ item.detail }}
              <span v-if="item.unread" class="sr-only">, {{ t('notifications.unread') }}</span>
            </span>
          </li>
        </ul>
      </section>
    </template>
  </UPopover>
</template>
