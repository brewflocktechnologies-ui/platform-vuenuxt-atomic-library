<script setup lang="ts">
import { nextTick, useTemplateRef, watch } from 'vue'
import UButton from '@nuxt/ui/components/Button.vue'
import UCheckbox from '@nuxt/ui/components/Checkbox.vue'
import UInput from '@nuxt/ui/components/Input.vue'
import USeparator from '@nuxt/ui/components/Separator.vue'
import { useMessages } from '../../composables/useMessages'
import { PBrandMark } from '../../atoms/BrandMark'
import { PGlyph } from '../../atoms/Glyph'

defineOptions({ name: 'PAuthCard' })

const props = defineProps<{
  /** The sign or letter on the round emblem. */
  mark: string
  title: string
  lead: string
  submitLabel: string
  /** Text between the form and the single sign-on buttons. */
  dividerLabel: string
  /** Single sign-on buttons, by the name they show. */
  providers: string[]
  switchPrompt: string
  switchLabel: string
  /** Where the link to the other form goes. */
  switchTo: string
  /** Ask for a full name, as when creating an account. */
  askName?: boolean
  /** Show "Remember me" and "Forgot password?". */
  showOptions?: boolean
  /** While true nothing can be sent. */
  busy?: boolean
  /** For the password field, so password managers know what to offer. */
  passwordAutocomplete?: 'current-password' | 'new-password'
}>()
const emit = defineEmits<{ submit: []; provider: [name: string]; forgot: [] }>()
const name = defineModel<string>('name', { default: '' })
const email = defineModel<string>('email', { default: '' })
const password = defineModel<string>('password', { default: '' })
const remember = defineModel<boolean>('remember', { default: false })
const { t } = useMessages()

// The form is swapped under the reader, so move focus to the new heading.
const heading = useTemplateRef<HTMLHeadingElement>('heading')
watch(
  () => props.title,
  async () => {
    await nextTick()
    heading.value?.focus()
  },
)
</script>

<template>
  <div
    data-part="auth-card"
    class="rounded-2xl border border-default bg-default p-8 shadow-modal max-[379px]:px-[18px] max-[379px]:py-6"
  >
    <PBrandMark class="mb-3.5" variant="emblem" :mark="mark" />
    <div class="mb-5 text-center">
      <h2 ref="heading" class="mb-1 text-[24px] font-bold outline-none" tabindex="-1">
        {{ title }}
      </h2>
      <p class="text-[13px] text-muted">{{ lead }}</p>
    </div>

    <form :key="title" @submit.prevent="emit('submit')">
      <UInput
        v-if="askName"
        v-model="name"
        data-part="auth-input"
        class="mb-3 w-full"
        name="name"
        autocomplete="name"
        :placeholder="t('auth.name')"
        :aria-label="t('auth.name')"
        required
      >
        <template #leading><PGlyph name="user" :size="16" /></template>
      </UInput>
      <UInput
        v-model="email"
        data-part="auth-input"
        class="mb-3 w-full"
        type="email"
        name="email"
        autocomplete="email"
        :placeholder="t('auth.email')"
        :aria-label="t('auth.email')"
        required
      >
        <template #leading><PGlyph name="mail" :size="16" /></template>
      </UInput>
      <UInput
        v-model="password"
        data-part="auth-input"
        class="mb-3 w-full"
        type="password"
        name="password"
        :autocomplete="passwordAutocomplete ?? 'current-password'"
        :placeholder="t('auth.password')"
        :aria-label="t('auth.password')"
        required
      >
        <template #leading><PGlyph name="lock" :size="16" /></template>
      </UInput>

      <div v-if="showOptions" class="mb-5 flex items-center justify-between gap-3">
        <UCheckbox v-model="remember" data-part="remember" size="sm" :label="t('auth.remember')" />
        <UButton
          data-part="link-action"
          variant="link"
          :label="t('auth.forgot')"
          @click="emit('forgot')"
        />
      </div>

      <UButton
        data-part="primary-action"
        type="submit"
        class="w-full justify-center"
        :disabled="busy"
        :label="submitLabel"
      />
    </form>

    <div class="my-[18px] flex items-center gap-3 text-[12px] whitespace-nowrap text-muted">
      <USeparator class="flex-1" decorative />
      <span>{{ dividerLabel }}</span>
      <USeparator class="flex-1" decorative />
    </div>

    <div class="mb-[18px] grid grid-cols-3 gap-2.5">
      <UButton
        v-for="provider in providers"
        :key="provider"
        data-part="secondary-action"
        color="neutral"
        variant="outline"
        class="justify-center"
        :disabled="busy"
        :label="provider"
        @click="emit('provider', provider)"
      />
    </div>

    <p class="text-center text-[13px] text-muted">
      {{ switchPrompt }}
      <UButton
        data-part="link-action switch-action"
        variant="link"
        class="ml-1 align-baseline font-bold"
        :to="switchTo"
        :label="switchLabel"
      />
    </p>
  </div>
</template>
