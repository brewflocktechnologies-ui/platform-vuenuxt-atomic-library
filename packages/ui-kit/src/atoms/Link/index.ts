import type ULink from '@nuxt/ui/components/Link.vue'
import Impl from './Link.vue'

/** Same props, slots, events and output as Nuxt UI's ULink. */
export const PLink = Impl as unknown as typeof ULink
