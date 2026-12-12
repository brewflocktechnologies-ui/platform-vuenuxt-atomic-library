import type USelectMenu from '@nuxt/ui/components/SelectMenu.vue'
import Impl from './Select.vue'

/** Same props, slots, events and output as Nuxt UI's USelectMenu. */
export const PSelect = Impl as unknown as typeof USelectMenu
