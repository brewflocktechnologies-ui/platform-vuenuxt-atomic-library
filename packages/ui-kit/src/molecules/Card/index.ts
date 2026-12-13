import type UCard from '@nuxt/ui/components/Card.vue'
import Impl from './Card.vue'

/** Same props, slots, events and output as Nuxt UI's UCard. */
export const PCard = Impl as unknown as typeof UCard
