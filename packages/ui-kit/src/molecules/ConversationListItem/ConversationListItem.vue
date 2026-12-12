<script setup lang="ts">
import { computed } from 'vue'
import UButton from '@nuxt/ui/components/Button.vue'
import { useMessages } from '../../composables/useMessages'
import { PAvatar } from '../../atoms/Avatar'
import { PBadge } from '../../atoms/Badge'
import { PTimestamp } from '../../atoms/Timestamp'
import { POwnerBadge } from '../OwnerBadge'
import { PSlaTimer } from '../SlaTimer'

defineOptions({ name: 'PConversationListItem' })

const props = withDefaults(
  defineProps<{
    contactName: string
    /** The last message, one line. */
    preview: string
    lastAt: Date | string | number
    owner: 'ai' | 'queue' | 'me' | 'teammate'
    /** Name of the teammate when `owner` is `teammate`. */
    ownerName?: string
    unread?: number
    selected?: boolean
    /** When a reply is due. Shows the SLA timer. */
    slaDueAt?: Date | string | number
  }>(),
  { ownerName: undefined, unread: 0, selected: false, slaDueAt: undefined },
)

const { t } = useMessages()
const unreadLabel = computed(() => t('conversation.unread', { count: props.unread }))
</script>

<template>
  <!-- The whole row is one control. Its height is the row-height design token, so density changes it. -->
  <UButton
    :variant="selected ? 'soft' : 'ghost'"
    color="neutral"
    block
    class="h-(--p-conversation-row-height) justify-start gap-3 text-start"
    :aria-current="selected ? 'true' : undefined"
    :data-selected="selected"
    :data-owner="owner"
  >
    <PAvatar :alt="contactName" size="sm" />
    <span class="flex min-w-0 flex-1 flex-col">
      <span class="flex items-center gap-2">
        <span class="truncate text-highlighted" :class="unread ? 'font-semibold' : 'font-medium'">{{
          contactName
        }}</span>
        <POwnerBadge :owner="owner" :name="ownerName" size="xs" class="shrink-0" />
        <PTimestamp :value="lastAt" class="ms-auto shrink-0 text-xs font-normal text-muted" />
      </span>
      <span class="flex items-center gap-2">
        <span class="truncate text-sm font-normal text-muted">{{ preview }}</span>
        <PSlaTimer v-if="slaDueAt" :due-at="slaDueAt" size="xs" class="ms-auto shrink-0" />
        <PBadge
          v-if="unread"
          color="primary"
          variant="solid"
          size="xs"
          class="shrink-0"
          :class="{ 'ms-auto': !slaDueAt }"
        >
          {{ unread }}<span class="sr-only"> {{ unreadLabel }}</span>
        </PBadge>
      </span>
    </span>
  </UButton>
</template>
