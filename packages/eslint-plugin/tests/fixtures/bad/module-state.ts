// expect: ds/no-module-reactive-state, ds/no-module-reactive-state
// file: src/composables/useBad.ts
import { reactive, ref } from 'vue'

export const current = ref<string | null>(null)
export const registry = reactive<Record<string, string>>({})
