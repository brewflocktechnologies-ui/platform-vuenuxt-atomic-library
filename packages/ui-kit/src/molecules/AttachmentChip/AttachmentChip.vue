<script setup lang="ts">
import { computed } from 'vue'
import UChatAttachment from '@nuxt/ui/components/ChatAttachment.vue'

defineOptions({ name: 'PAttachmentChip' })

const props = defineProps<{
  /** The file name, shown as the label. */
  name: string
  /** Size in bytes, shown next to the type. */
  bytes?: number
  /** File type, for the icon and the preview, for example `image/png`. */
  type?: string
  /** A preview or download URL. */
  url?: string
  /** `uploading` shows the loading icon, `error` the error icon. */
  status?: 'idle' | 'uploading' | 'error'
  /** Show a remove button. */
  removable?: boolean
}>()

const emit = defineEmits<{ remove: [] }>()

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

const extension = computed(() =>
  props.name.includes('.') ? props.name.split('.').pop()?.toUpperCase() : undefined,
)
const description = computed(() =>
  [extension.value, props.bytes === undefined ? undefined : formatBytes(props.bytes)]
    .filter(Boolean)
    .join(' · '),
)
</script>

<template>
  <UChatAttachment
    :name="name"
    :type="type"
    :url="url"
    :description="description"
    :status="status ?? 'idle'"
    :removable="removable"
    :data-status="status ?? 'idle'"
    @remove="emit('remove')"
  />
</template>
