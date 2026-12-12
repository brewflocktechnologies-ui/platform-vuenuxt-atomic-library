<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { useEventListener } from '@vueuse/core'
import UInput from '@nuxt/ui/components/Input.vue'
import { useMessages } from '../../composables/useMessages'
import { PIconButton } from '../../atoms/IconButton'
import { PKbd } from '../../atoms/Kbd'

defineOptions({ name: 'PSearchField' })

const props = withDefaults(
  defineProps<{
    modelValue?: string
    placeholder?: string
    /** The accessible name. Defaults to "Search". */
    label?: string
    /** How long to wait after typing before `search` is emitted (ms). */
    debounce?: number
    /** Key that focuses the field from anywhere on the page. Empty to switch it off. */
    hintKey?: string
  }>(),
  { modelValue: '', placeholder: undefined, label: undefined, debounce: 250, hintKey: '/' },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  /** The text to search for, after the debounce. */
  search: [value: string]
  clear: []
}>()

const { t } = useMessages()
const field = ref<{ inputRef?: HTMLInputElement | null } | null>(null)
let timer: ReturnType<typeof setTimeout> | undefined

function onInput(value: string | number | null | undefined) {
  const text = value == null ? '' : String(value)
  emit('update:modelValue', text)
  clearTimeout(timer)
  timer = setTimeout(() => emit('search', text), props.debounce)
}

function clear() {
  clearTimeout(timer)
  emit('update:modelValue', '')
  emit('search', '')
  emit('clear')
  focus()
}

function focus() {
  field.value?.inputRef?.focus()
}

// The hint key focuses the field, unless the person is already typing somewhere.
useEventListener(window, 'keydown', (event: KeyboardEvent) => {
  if (
    !props.hintKey ||
    event.key !== props.hintKey ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey
  )
    return
  const target = event.target as HTMLElement | null
  if (target && (target.isContentEditable || /^(input|textarea|select)$/i.test(target.tagName)))
    return
  event.preventDefault()
  focus()
})

onBeforeUnmount(() => clearTimeout(timer))
defineExpose({ focus })
</script>

<template>
  <div role="search" class="w-full">
    <UInput
      ref="field"
      class="w-full"
      icon="i-lucide-search"
      :model-value="modelValue"
      :placeholder="placeholder ?? t('search.placeholder')"
      :aria-label="label ?? t('search.label')"
      @update:model-value="onInput"
      @keydown.esc="modelValue && clear()"
    >
      <template v-if="modelValue || hintKey" #trailing>
        <PIconButton
          v-if="modelValue"
          :label="t('search.clear')"
          icon="i-lucide-x"
          size="xs"
          @click="clear"
        />
        <PKbd v-else :value="hintKey" size="sm" aria-hidden="true" />
      </template>
    </UInput>
  </div>
</template>
