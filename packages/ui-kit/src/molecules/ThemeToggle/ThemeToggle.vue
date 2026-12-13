<script setup lang="ts">
import { computed } from 'vue'
import UButton from '@nuxt/ui/components/Button.vue'
import { useMessages } from '../../composables/useMessages'
import { useThemeMode } from '../../theme'
import { PGlyph } from '../../atoms/Glyph'

defineOptions({ name: 'PThemeToggle' })

const { t } = useMessages()
const { preference, resolved } = useThemeMode()
const dark = computed(() => resolved.value === 'dark')

function toggle() {
  preference.value = dark.value ? 'light' : 'dark'
}
</script>

<template>
  <UButton
    data-part="icon-action"
    color="neutral"
    variant="ghost"
    square
    :title="t('theme.hint')"
    :aria-label="t('theme.switch')"
    :aria-pressed="dark"
    @click="toggle"
  >
    <PGlyph :name="dark ? 'sun' : 'moon'" :size="17" />
  </UButton>
</template>
