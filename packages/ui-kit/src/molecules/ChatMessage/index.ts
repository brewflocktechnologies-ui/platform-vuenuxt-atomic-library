import type UChatMessage from '@nuxt/ui/components/ChatMessage.vue'
import Impl from './ChatMessage.vue'

/** Same props, slots, events and output as Nuxt UI's UChatMessage. */
export const PChatMessage = Impl as unknown as typeof UChatMessage
