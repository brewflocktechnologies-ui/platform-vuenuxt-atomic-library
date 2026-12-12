import type UInput from '@nuxt/ui/components/Input.vue'
import Impl from './Input.vue'

/** Same props, slots, events and output as Nuxt UI's UInput. */
export const PInput = Impl as unknown as typeof UInput
