<script setup lang="ts">
import UButton from '@nuxt/ui/components/Button.vue'
import UModal from '@nuxt/ui/components/Modal.vue'
import { useMessages } from '../../composables/useMessages'

defineOptions({ name: 'PFormDialog' })

defineProps<{
  title: string
  description?: string
  /** Says what submitting does, for example "Create agent". */
  submitLabel: string
  cancelLabel?: string
  /** While true the form cannot be sent again. */
  busy?: boolean
}>()
const emit = defineEmits<{ submit: [] }>()
const open = defineModel<boolean>('open', { required: true })
const { t } = useMessages()
</script>

<template>
  <UModal
    v-model:open="open"
    class="max-w-[440px]"
    :title="title"
    :description="description"
    :close="false"
  >
    <template #body>
      <form data-part="form-dialog" novalidate @submit.prevent="emit('submit')">
        <div class="flex flex-col gap-4"><slot /></div>
        <div class="mt-[18px] flex justify-end gap-2.5">
          <UButton
            data-part="secondary-action"
            color="neutral"
            variant="outline"
            :label="cancelLabel ?? t('action.cancel')"
            @click="open = false"
          />
          <UButton data-part="primary-action" type="submit" :disabled="busy" :label="submitLabel" />
        </div>
      </form>
    </template>
  </UModal>
</template>
