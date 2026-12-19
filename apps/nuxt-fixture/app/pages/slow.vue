<script setup lang="ts">
import { PButton } from '@brewflocktechnologies-ui/ui-kit'

// A deliberately slow response, so many requests are in flight at the same time and races have room to happen.
const { data } = await useAsyncData(
  'slow',
  () => new Promise<string>((resolve) => setTimeout(() => resolve('done'), 200)),
)
const theme = useRenderedTheme()
</script>

<template>
  <main class="p-6">
    <h1 class="text-lg font-semibold text-highlighted" data-testid="tenant">
      {{ theme.tenantId ?? 'baseline' }}
    </h1>
    <p class="text-muted">Loaded: {{ data }}</p>
    <PButton label="Send reply" data-testid="send" />
  </main>
</template>
