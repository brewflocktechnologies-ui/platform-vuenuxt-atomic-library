import type UButton from '@nuxt/ui/components/Button.vue'
import Impl from './Button.vue'

/** Same props, slots, events and output as Nuxt UI's UButton. */
export const PButton = Impl as unknown as typeof UButton
