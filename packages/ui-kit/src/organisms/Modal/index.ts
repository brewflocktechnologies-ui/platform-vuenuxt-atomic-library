import type UModal from '@nuxt/ui/components/Modal.vue'
import Impl from './Modal.vue'

/** Same props, slots, events and output as Nuxt UI's UModal. */
export const PModal = Impl as unknown as typeof UModal
