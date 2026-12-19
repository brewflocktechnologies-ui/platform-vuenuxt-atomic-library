<script setup lang="ts">
import { computed, inject, provide } from 'vue'
import UApp from '@nuxt/ui/components/App.vue'
import { useMessages } from '../../composables/useMessages'
import type { Density, ThemeArtifactLike, ThemeMode } from '../../theme/context'
import {
  SCOPE_ID,
  artifactProblem,
  scopeVars,
  themeScopeKey,
  type ThemeScope,
} from '../../theme/scope'

defineOptions({ name: 'PThemeProvider' })

const props = withDefaults(
  defineProps<{
    /** The theme artefact the engine compiled. */
    artifact: ThemeArtifactLike
    /** A scope always has a mode: it does not follow the page. */
    mode: ThemeMode
    /** Defaults to the density in the artefact. */
    density?: Density
    /** The element to render. */
    as?: string
    /** Names the scope. Lower case letters, digits and hyphens, 3 to 40 characters. Unique on the page. */
    id: string
  }>(),
  { density: undefined, as: 'div' },
)

const { t } = useMessages()
const parent = inject(themeScopeKey, null)

const problem = computed(() => {
  if (!SCOPE_ID.test(props.id))
    return 'its id is not 3 to 40 lower case letters, digits and hyphens'
  if (props.mode !== 'light' && props.mode !== 'dark') return 'its mode is not light or dark'
  return artifactProblem(props.artifact)
})

const elementId = computed(() => `theme-scope-${props.id}`)
const density = computed<Density>(() => props.density ?? props.artifact?.density ?? 'comfortable')
const resolved = computed(() => (problem.value ? null : scopeVars(props.artifact, props.mode)))

if (import.meta.env?.DEV && problem.value) {
  console.error(
    `[platform-ui] <PThemeProvider id="${props.id}"> cannot use this theme: ${problem.value}.`,
  )
}

// Getters, so a change to a prop shows up in everything that reads the scope.
provide(themeScopeKey, {
  get id() {
    return props.id
  },
  get artifact() {
    return props.artifact
  },
  get mode() {
    return props.mode
  },
  get density() {
    return density.value
  },
} satisfies ThemeScope)
</script>

<template>
  <component
    :is="as"
    :id="elementId"
    :data-theme-scope="id"
    :data-theme-revision="problem ? undefined : artifact.revision"
    :data-density="density"
    :class="[mode, 'bg-default', 'text-default', 'font-sans']"
    :style="resolved?.vars"
  >
    <p v-if="problem" role="alert">{{ t('theme.invalid', { reason: problem }) }}</p>
    <!-- Only the outermost provider renders UApp, so there is one toaster and one overlay host for the scope. -->
    <template v-else-if="parent">
      <slot />
    </template>
    <UApp v-else :portal="`#${elementId}`">
      <slot />
    </UApp>
  </component>
</template>
