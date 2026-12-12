<script setup lang="ts">
import { computed } from 'vue'
import UError from '@nuxt/ui/components/Error.vue'
import { useMessages } from '../../composables/useMessages'
import { PButton } from '../../atoms/Button'

defineOptions({ name: 'PErrorPage' })

const props = withDefaults(
  defineProps<{
    /** The HTTP status. 404, 403 and 500 have their own wording; anything else reads as a server problem. */
    status?: 404 | 403 | 500 | number
    /** Where "Back" goes. */
    to?: string
  }>(),
  { status: 500, to: '/' },
)

const { t } = useMessages()
const kind = computed(() => (props.status === 404 || props.status === 403 ? props.status : 500))

// Fixed wording per status. The server's own message is never shown, so no internal detail can leak.
const error = computed(() => ({
  statusCode: props.status,
  statusMessage: t(`error.${kind.value}.title`),
  message: t(`error.${kind.value}.description`),
}))
</script>

<template>
  <div
    class="flex min-h-full flex-1 flex-col items-center justify-center gap-4 p-6"
    :data-status="status"
  >
    <UError :error="error" :clear="false" />
    <PButton :to="to" color="neutral" variant="outline" icon="i-lucide-arrow-left">{{
      t('error.back')
    }}</PButton>
  </div>
</template>
