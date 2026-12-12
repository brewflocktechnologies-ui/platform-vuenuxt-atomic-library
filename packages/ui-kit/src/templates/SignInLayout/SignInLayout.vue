<script setup lang="ts">
import { computed } from 'vue'
import UAuthForm from '@nuxt/ui/components/AuthForm.vue'
import UCard from '@nuxt/ui/components/Card.vue'
import { useMessages } from '../../composables/useMessages'
import { PAlert } from '../../molecules/Alert'

defineOptions({ name: 'PSignInLayout' })

const props = withDefaults(
  defineProps<{
    brand?: { name: string; logoUrl?: string }
    /** Sign-in buttons for single sign-on, for example `{ label: 'Continue with Google', icon: 'i-lucide-globe', onClick }`. */
    providers?: Array<{ label: string; icon?: string; onClick?: () => void }>
    /** Show the email and password fields. Off for single sign-on only. */
    password?: boolean
    loading?: boolean
    /** A failed sign-in. Shown as text, so it is not only a red outline. */
    error?: string
  }>(),
  { brand: undefined, providers: () => [], password: true, loading: false, error: undefined },
)

// The kit never sees or stores credentials: it emits what was typed and the app does the signing in.
const emit = defineEmits<{ submit: [data: { email: string; password: string }] }>()
const { t } = useMessages()

const fields = computed(() =>
  props.password
    ? [
        {
          name: 'email',
          type: 'text' as const,
          label: t('signin.email'),
          required: true,
          autocomplete: 'username',
        },
        {
          name: 'password',
          type: 'password' as const,
          label: t('signin.password'),
          required: true,
          autocomplete: 'current-password',
        },
      ]
    : [],
)
</script>

<template>
  <div class="flex min-h-full flex-1 items-center justify-center p-4">
    <UCard class="w-full max-w-md" variant="subtle">
      <div class="flex flex-col gap-4">
        <div v-if="brand" class="flex justify-center">
          <img v-if="brand.logoUrl" :src="brand.logoUrl" :alt="brand.name" class="h-10 w-auto" />
          <span v-else class="text-lg font-semibold text-highlighted">{{ brand.name }}</span>
        </div>
        <PAlert
          v-if="error"
          color="error"
          variant="subtle"
          icon="i-lucide-circle-alert"
          :title="error"
        />
        <UAuthForm
          :title="t('signin.title')"
          :description="t('signin.description')"
          :fields="fields"
          :providers="providers"
          :loading="loading"
          :submit="{ label: t('signin.submit') }"
          @submit="emit('submit', ($event as { data: { email: string; password: string } }).data)"
        />
      </div>
    </UCard>
  </div>
</template>
