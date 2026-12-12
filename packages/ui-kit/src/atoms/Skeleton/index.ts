import type USkeleton from '@nuxt/ui/components/Skeleton.vue'
import Impl from './Skeleton.vue'

/** Same props, slots, events and output as Nuxt UI's USkeleton. */
export const PSkeleton = Impl as unknown as typeof USkeleton
