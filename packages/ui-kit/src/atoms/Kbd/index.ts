import type UKbd from '@nuxt/ui/components/Kbd.vue'
import Impl from './Kbd.vue'

/** Same props, slots, events and output as Nuxt UI's UKbd. */
export const PKbd = Impl as unknown as typeof UKbd
