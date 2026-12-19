<script setup lang="ts">
import {
  PBadge,
  PButton,
  PInput,
  PModal,
  PPopover,
  PThemeToggle,
  usePlatformToast,
} from '@brewflocktechnologies-ui/ui-kit'

const { logoUrl } = useThemeAssets()
const theme = useRenderedTheme()
const { notify } = usePlatformToast()
</script>

<template>
  <main class="flex flex-col gap-4 p-6">
    <header class="flex items-center gap-3">
      <img v-if="logoUrl" :src="logoUrl" :alt="`${theme.tenantId} logo`" width="32" height="32" />
      <h1 class="text-lg font-semibold text-highlighted" data-testid="name">
        {{ theme.name ?? 'Baseline' }}
      </h1>
      <PThemeToggle />
    </header>

    <div class="flex items-center gap-3">
      <PButton label="Send reply" data-testid="send" />
      <PBadge label="Open" data-testid="badge" />
      <PInput placeholder="Search conversations" aria-label="Search conversations" />
    </div>

    <UCard>
      <p class="text-muted">Customer replied two minutes ago.</p>
    </UCard>

    <div class="flex items-center gap-3">
      <PModal title="Close this conversation" description="The customer is told it is resolved.">
        <PButton label="Open dialog" variant="outline" data-testid="open-dialog" />
        <template #footer>
          <PButton label="Close conversation" data-testid="dialog-action" />
        </template>
      </PModal>
      <PPopover>
        <PButton label="Open menu" variant="outline" data-testid="open-menu" />
        <template #content>
          <div class="p-4"><PButton label="Assign to me" data-testid="menu-action" /></div>
        </template>
      </PPopover>
      <PButton
        label="Show toast"
        variant="soft"
        data-testid="show-toast"
        @click="notify({ title: 'Reply sent', color: 'primary' })"
      />
    </div>
  </main>
</template>
