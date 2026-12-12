import type UFormField from '@nuxt/ui/components/FormField.vue'
import Impl from './FormField.vue'

/** Same props, slots, events and output as Nuxt UI's UFormField. */
export const PFormField = Impl as unknown as typeof UFormField
