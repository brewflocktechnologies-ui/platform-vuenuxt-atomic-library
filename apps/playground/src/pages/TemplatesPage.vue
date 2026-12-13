<script setup lang="ts">
import { PButton } from '@brewflocktechnologies-ui/ui-kit'
import ShowcaseSection from '../components/ShowcaseSection.vue'
import { inLayer } from '../catalog'

// Templates fill the whole screen, so each one is shown in its own frame.
const templates = inLayer('template')
</script>

<template>
  <ShowcaseSection v-for="template in templates" :key="template.name" :name="template.name">
    <div>
      <PButton
        :to="`/preview/${template.name}`"
        target="_blank"
        color="neutral"
        variant="outline"
        trailing-icon="i-lucide-external-link"
      >
        Open full screen
      </PButton>
    </div>
    <iframe
      :src="`/preview/${template.name}`"
      :title="`${template.name} preview`"
      loading="lazy"
      class="h-144 w-full rounded-md border border-default bg-default"
    />
  </ShowcaseSection>
</template>
