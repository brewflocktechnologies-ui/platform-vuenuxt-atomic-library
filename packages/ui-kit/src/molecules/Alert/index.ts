import type UAlert from '@nuxt/ui/components/Alert.vue'
import Impl from './Alert.vue'

/** Same props, slots, events and output as Nuxt UI's UAlert. */
export const PAlert = Impl as unknown as typeof UAlert
