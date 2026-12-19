<script setup lang="ts">
import { ref } from 'vue'
import UFormField from '@nuxt/ui/components/FormField.vue'
import UInput from '@nuxt/ui/components/Input.vue'

defineOptions({ name: 'PTextField' })

// A composite: it declares its own props, and sends Nuxt UI only what was set. A boolean that was not set is
// `undefined`, never `false`, so Nuxt UI keeps its own defaults.
withDefaults(
  defineProps<{
    /** The visible label. Every text field has one. */
    label: string
    modelValue?: string
    /** Help shown under the label, linked to the field for screen readers. */
    hint?: string
    /** The error message. Setting it marks the field invalid. It is text, not only a colour. */
    error?: string
    placeholder?: string
    type?: 'text' | 'email' | 'password' | 'search' | 'tel' | 'url' | 'number'
    name?: string
    autocomplete?: string
    required?: boolean
    disabled?: boolean
    /** Nuxt UI's own sizes. */
    size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  }>(),
  {
    modelValue: '',
    hint: undefined,
    error: undefined,
    placeholder: undefined,
    type: 'text',
    name: undefined,
    autocomplete: undefined,
    required: undefined,
    disabled: undefined,
    size: undefined,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const input = ref<{ inputRef?: HTMLInputElement | null } | null>(null)
const focus = () => input.value?.inputRef?.focus()
defineExpose({ focus })
</script>

<template>
  <UFormField
    :label="label"
    :description="hint"
    :error="error || undefined"
    :name="name"
    :required="required || undefined"
    :size="size"
  >
    <UInput
      ref="input"
      class="w-full"
      :model-value="modelValue"
      :type="type"
      :placeholder="placeholder"
      :autocomplete="autocomplete"
      :disabled="disabled || undefined"
      :required="required || undefined"
      @update:model-value="
        (v: string | number | null | undefined) =>
          emit('update:modelValue', v == null ? '' : String(v))
      "
    />
  </UFormField>
</template>
