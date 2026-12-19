// file: src/composables/useGood.ts
import { ref } from 'vue'

/** State created inside the function: every caller, and every server request, gets its own. */
export function useGood() {
  const current = ref<string | null>(null)
  return { current }
}
