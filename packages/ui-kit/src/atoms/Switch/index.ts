import type USwitch from '@nuxt/ui/components/Switch.vue'
import Impl from './Switch.vue'

/** Same props, slots, events and output as Nuxt UI's USwitch. */
export const PSwitch = Impl as unknown as typeof USwitch
