import type UTable from '@nuxt/ui/components/Table.vue'
import Impl from './Table.vue'

/** Same props, slots, events and output as Nuxt UI's UTable. */
export const PTable = Impl as unknown as typeof UTable
