<script setup lang="ts">
import { onMounted, ref, nextTick } from 'vue'
import UCard from '@nuxt/ui/components/Card.vue'
import { announce } from '../../composables/useAnnouncer'
import { useMessages } from '../../composables/useMessages'
import { PButton } from '../../atoms/Button'
import { PTextarea } from '../../atoms/Textarea'
import { PFormField } from '../../molecules/FormField'
import { PHandoffReasonTag } from '../../molecules/HandoffReasonTag'
import { POwnerBadge } from '../../molecules/OwnerBadge'
import { PSlaTimer } from '../../molecules/SlaTimer'
import type { HandoffPacket } from '../../types'

defineOptions({ name: 'PHandoffPacketCard' })

const props = withDefaults(defineProps<{ packet: HandoffPacket; announceOnShow?: boolean }>(), {
  announceOnShow: true,
})

const emit = defineEmits<{
  /** The agent takes the conversation. */
  takeOver: []
  /** The agent hands it back to the AI, with an instruction about what to do differently. */
  handBack: [instruction: string]
}>()

const { t } = useMessages()
const handingBack = ref(false)
const instruction = ref('')
const form = ref<HTMLElement | null>(null)

function startHandBack() {
  handingBack.value = true
  nextTick(() => form.value?.querySelector('textarea')?.focus())
}

function confirmHandBack() {
  emit('handBack', instruction.value.trim())
  handingBack.value = false
  instruction.value = ''
}

// A handoff needs a person now, so it interrupts (at most one such message every 5 seconds, app-wide).
onMounted(() => {
  if (props.announceOnShow)
    announce(t('handoff.announce', { reason: t(`handoff.${props.packet.reason}`) }), 'assertive')
})
</script>

<template>
  <UCard
    variant="outline"
    :data-reason="packet.reason"
    role="region"
    :aria-label="t('handoff.title')"
  >
    <template #header>
      <div class="flex flex-wrap items-center gap-2">
        <POwnerBadge owner="ai" />
        <h3 class="text-sm font-semibold text-highlighted">{{ t('handoff.title') }}</h3>
        <PHandoffReasonTag :reason="packet.reason" />
        <PSlaTimer v-if="packet.slaDueAt" :due-at="packet.slaDueAt" class="ms-auto" />
      </div>
    </template>

    <div class="flex flex-col gap-3 text-sm">
      <p class="text-default">{{ packet.summary }}</p>

      <dl class="flex flex-col gap-2">
        <div v-if="packet.customerAsk">
          <dt class="font-medium text-highlighted">{{ t('handoff.customerAsk') }}</dt>
          <dd class="text-toned">{{ packet.customerAsk }}</dd>
        </div>
        <div v-if="packet.attempted?.length">
          <dt class="font-medium text-highlighted">{{ t('handoff.attempted') }}</dt>
          <dd>
            <ul class="list-disc ps-5 text-toned">
              <li v-for="step in packet.attempted" :key="step">{{ step }}</li>
            </ul>
          </dd>
        </div>
        <div v-if="packet.suggestedAction">
          <dt class="font-medium text-highlighted">{{ t('handoff.suggested') }}</dt>
          <dd class="text-toned">{{ packet.suggestedAction }}</dd>
        </div>
      </dl>

      <div v-if="handingBack" ref="form" class="flex flex-col gap-2">
        <PFormField :label="t('handoff.instruction')" name="handback-instruction">
          <PTextarea
            v-model="instruction"
            :rows="3"
            class="w-full"
            :placeholder="t('handoff.instructionHint')"
          />
        </PFormField>
      </div>
    </div>

    <template #footer>
      <div class="flex flex-wrap items-center gap-2">
        <template v-if="handingBack">
          <PButton color="primary" icon="i-lucide-undo-2" @click="confirmHandBack">{{
            t('handoff.confirmHandBack')
          }}</PButton>
          <PButton color="neutral" variant="ghost" @click="handingBack = false">{{
            t('draft.cancel')
          }}</PButton>
        </template>
        <template v-else>
          <PButton color="primary" icon="i-lucide-hand" @click="emit('takeOver')">{{
            t('composer.takeOver')
          }}</PButton>
          <PButton
            color="neutral"
            variant="outline"
            icon="i-lucide-undo-2"
            @click="startHandBack"
            >{{ t('handoff.handBack') }}</PButton
          >
        </template>
      </div>
    </template>
  </UCard>
</template>
