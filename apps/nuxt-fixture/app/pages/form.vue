<script setup lang="ts">
import { PButton, PInput } from '@brewflocktechnologies-ui/ui-kit'
</script>

<template>
  <main class="flex flex-col gap-4 p-6">
    <h1 class="text-lg font-semibold text-highlighted">Reply settings</h1>
    <PInput
      model-value="not an address"
      color="error"
      highlight
      aria-label="Email"
      aria-invalid="true"
      data-testid="invalid"
    />
    <PInput model-value="locked" disabled aria-label="Account" data-testid="disabled" />
    <PButton label="Save" disabled data-testid="save" />
  </main>
</template>
