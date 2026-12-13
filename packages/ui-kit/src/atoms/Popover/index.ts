import type UPopover from '@nuxt/ui/components/Popover.vue'
import Impl from './Popover.vue'

/** Same props, slots, events and output as Nuxt UI's UPopover. */
export const PPopover = Impl as unknown as typeof UPopover
