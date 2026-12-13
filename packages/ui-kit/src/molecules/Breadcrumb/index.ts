import type UBreadcrumb from '@nuxt/ui/components/Breadcrumb.vue'
import Impl from './Breadcrumb.vue'

/** Same props, slots, events and output as Nuxt UI's UBreadcrumb. */
export const PBreadcrumb = Impl as unknown as typeof UBreadcrumb
