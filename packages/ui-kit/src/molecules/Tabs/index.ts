import type UTabs from '@nuxt/ui/components/Tabs.vue'
import Impl from './Tabs.vue'

/** Same props, slots, events and output as Nuxt UI's UTabs. */
export const PTabs = Impl as unknown as typeof UTabs
