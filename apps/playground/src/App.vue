<script setup lang="ts">
import { PButton } from '@brewflocktechnologies-ui/ui-kit'

const title = 'Platform UI playground'
</script>

<template>
  <UApp>
    <main class="space-y-6 p-6">
      <h1 class="text-2xl font-semibold text-highlighted">{{ title }}</h1>

      <section class="space-y-2">
        <h2 class="text-sm text-muted">UButton (Nuxt UI)</h2>
        <div class="flex gap-2">
          <UButton color="primary" icon="i-lucide-send">Primary</UButton>
          <UButton color="neutral" variant="outline">Outline</UButton>
          <UButton color="error" variant="soft" loading>Loading</UButton>
        </div>
      </section>

      <section class="space-y-2">
        <h2 class="text-sm text-muted">PButton (kit)</h2>
        <div class="flex gap-2">
          <PButton data-testid="kit-button" color="primary" icon="i-lucide-send">Primary</PButton>
          <PButton color="neutral" variant="outline">Outline</PButton>
          <PButton color="error" variant="soft" loading>Loading</PButton>
        </div>
      </section>

      <section class="space-y-2">
        <h2 class="text-sm text-muted">Chat tokens as Tailwind utilities</h2>
        <div data-testid="owner-ai" class="size-6 rounded-sm bg-owner-ai" />
      </section>

      <UInput placeholder="Search" icon="i-lucide-search" />
    </main>
  </UApp>
</template>
