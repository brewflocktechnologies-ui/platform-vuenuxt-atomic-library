<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import UAlert from '@nuxt/ui/components/Alert.vue'
import { announce } from '../../composables/useAnnouncer'
import { useMessages } from '../../composables/useMessages'

defineOptions({ name: 'PConnectionBanner' })

const props = withDefaults(
  defineProps<{
    state: 'live' | 'reconnecting' | 'offline'
    /** How long "Back online" stays after the connection returns (ms). */
    recoveredForMs?: number
  }>(),
  { recoveredForMs: 3000 },
)

const { t } = useMessages()

// connection.live is success, reconnecting is warning, offline is error (the connection design tokens).
const LOOKS = {
  live: { color: 'success', icon: 'i-lucide-wifi' },
  reconnecting: { color: 'warning', icon: 'i-lucide-wifi-sync' },
  offline: { color: 'error', icon: 'i-lucide-wifi-off' },
} as const

// When live, the banner is hidden, except for a short "Back online" after a problem.
const recovered = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

watch(
  () => props.state,
  (next, previous) => {
    clearTimeout(timer)
    recovered.value = false
    if (next === 'live') {
      if (previous && previous !== 'live') {
        recovered.value = true
        timer = setTimeout(() => (recovered.value = false), props.recoveredForMs)
        announce(t('connection.live'), 'polite')
      }
      return
    }
    // Reconnecting is worth a polite note. Being offline interrupts: the agent must know messages will not send.
    announce(t(`connection.${next}`), next === 'offline' ? 'assertive' : 'polite')
  },
  { immediate: true },
)

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <UAlert
    v-if="state !== 'live' || recovered"
    :color="LOOKS[state].color"
    variant="subtle"
    :icon="LOOKS[state].icon"
    :title="t(`connection.${state}`)"
    :data-connection="state"
  />
</template>
