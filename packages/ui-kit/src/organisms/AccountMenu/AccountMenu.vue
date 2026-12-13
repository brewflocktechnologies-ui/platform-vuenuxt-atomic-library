<script setup lang="ts">
import UAvatar from '@nuxt/ui/components/Avatar.vue'
import UButton from '@nuxt/ui/components/Button.vue'
import UPopover from '@nuxt/ui/components/Popover.vue'
import USeparator from '@nuxt/ui/components/Separator.vue'
import { useMessages } from '../../composables/useMessages'
import { PStatusDot } from '../../atoms/StatusDot'
import type { AccountMenuItem } from './types'

defineOptions({ name: 'PAccountMenu' })

defineProps<{
  name: string
  /** One line under the name, for example "Admin · Online". */
  detail: string
  status: 'online' | 'offline'
  items: AccountMenuItem[]
  /** Shows the avatar alone. The name stays for screen readers. */
  compact?: boolean
}>()
const emit = defineEmits<{ select: [id: string] }>()
const open = defineModel<boolean>('open', { default: false })
const { t } = useMessages()

function choose(item: AccountMenuItem) {
  if (!item.keepOpen) open.value = false
  emit('select', item.id)
}
</script>

<template>
  <UPopover
    v-model:open="open"
    :content="{ side: 'top', align: 'start', alignOffset: 2, sideOffset: 0 }"
  >
    <UButton
      data-part="account-trigger"
      :data-compact="compact || undefined"
      color="neutral"
      variant="ghost"
      :class="[
        'mt-auto flex w-full items-center gap-2.5 rounded-lg border text-left',
        compact
          ? 'justify-center border-transparent bg-transparent p-1.5'
          : 'justify-start border-default bg-muted p-2.5',
      ]"
    >
      <!-- The button is named by the text it shows, so speech control can find it. -->
      <span class="relative inline-flex shrink-0" aria-hidden="true">
        <span data-part="avatar" class="inline-flex"><UAvatar :alt="name" /></span>
        <PStatusDot
          data-part="account-status"
          :data-status="status"
          class="absolute right-px bottom-px ring-2 ring-(--p-color-bg-default)"
          size="sm"
          :label="t(`presence.${status}`)"
          :color="status === 'online' ? 'success' : 'neutral'"
        />
      </span>
      <span :class="compact ? 'sr-only' : 'overflow-hidden leading-[normal] whitespace-nowrap'">
        <strong class="block text-[13px] font-bold text-default">{{ name }}</strong>
        <span class="block text-[11px] font-normal text-muted">{{ detail }}</span>
      </span>
      <span class="sr-only">, {{ t('account.menu') }}</span>
    </UButton>

    <template #content>
      <div data-part="account-menu" class="w-[222px] p-1.5">
        <template v-for="item in items" :key="item.id">
          <USeparator v-if="item.divider" class="my-1" />
          <UButton
            data-part="menu-item"
            color="neutral"
            variant="ghost"
            :class="[
              'flex w-full justify-between rounded-md px-3 py-[9px] text-[13px] font-medium',
              item.tone === 'danger' ? 'text-error' : 'text-default',
            ]"
            @click="choose(item)"
          >
            <span>{{ item.label }}</span>
            <span v-if="item.hint" class="text-[12px] font-semibold text-primary">
              {{ item.hint }}
            </span>
          </UButton>
        </template>
      </div>
    </template>
  </UPopover>
</template>
