<script setup lang="ts">
import { ref } from 'vue'
import {
  PAvatar,
  PBadge,
  PButton,
  PCheckbox,
  PIcon,
  PIconButton,
  PInput,
  PKbd,
  PLink,
  PSelect,
  PSkeleton,
  PSpinner,
  PStatusDot,
  PSwitch,
  PTextarea,
  PTimestamp,
  PTooltip,
  PPopover,
  PSeparator,
  PBrandMark,
  PGlyph,
} from '@brewflocktechnologies-ui/ui-kit'
import ShowcaseSection from '../components/ShowcaseSection.vue'
import { ago, colors } from '../data'

const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const
const badgeVariants = ['solid', 'outline', 'soft', 'subtle'] as const
const variants = ['solid', 'outline', 'soft', 'subtle', 'ghost', 'link'] as const
const formats = ['relative', 'time', 'date', 'datetime'] as const
const icons = ['inbox', 'send', 'user', 'bot', 'clock', 'search', 'settings']
const keys = ['meta', 'shift', 'alt', 'enter', 'escape', 'K']

const checked = ref(true)
const enabled = ref(true)
const text = ref('')
const note = ref('')
const choice = ref('Queue')
const then = ago(95)

const glyphs = ['chat', 'people', 'mail', 'bell', 'user', 'lock', 'moon', 'sun', 'sidebar'] as const
</script>

<template>
  <ShowcaseSection name="PAvatar">
    <div class="flex flex-wrap items-center gap-3">
      <PAvatar v-for="size in sizes" :key="size" :size="size" alt="Ada Lovelace" />
      <PAvatar icon="i-lucide-user" alt="Customer" />
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PBadge">
    <div v-for="variant in badgeVariants" :key="variant" class="flex flex-wrap items-center gap-2">
      <PBadge v-for="color in colors" :key="color" :color="color" :variant="variant">
        {{ color }}
      </PBadge>
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PButton">
    <div class="flex flex-wrap items-center gap-2">
      <PButton v-for="color in colors" :key="color" :color="color">{{ color }}</PButton>
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <PButton v-for="variant in variants" :key="variant" :variant="variant">{{ variant }}</PButton>
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <PButton v-for="size in sizes" :key="size" :size="size">Size {{ size }}</PButton>
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <PButton icon="i-lucide-send">With icon</PButton>
      <PButton trailing-icon="i-lucide-arrow-right" variant="outline">Trailing icon</PButton>
      <PButton loading>Loading</PButton>
      <PButton disabled>Disabled</PButton>
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PCheckbox">
    <PCheckbox v-model="checked" label="Send me a copy" description="To your work email." />
    <PCheckbox label="Disabled option" disabled />
  </ShowcaseSection>

  <ShowcaseSection name="PIcon">
    <div class="flex flex-wrap items-center gap-4">
      <PIcon v-for="icon in icons" :key="icon" :name="`i-lucide-${icon}`" class="size-6" />
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PIconButton">
    <div class="flex flex-wrap items-center gap-2">
      <PIconButton label="Send" icon="i-lucide-send" />
      <PIconButton label="Attach a file" icon="i-lucide-paperclip" />
      <PIconButton label="Delete" icon="i-lucide-trash-2" color="error" variant="soft" />
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PInput">
    <div class="flex flex-wrap items-center gap-3">
      <PInput v-model="text" aria-label="Name" placeholder="Name" />
      <PInput aria-label="Search" placeholder="Search" icon="i-lucide-search" />
      <PInput aria-label="Disabled" placeholder="Disabled" disabled />
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PKbd">
    <div class="flex flex-wrap items-center gap-2">
      <PKbd v-for="key in keys" :key="key" :value="key" />
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PLink">
    <div class="flex flex-wrap items-center gap-4">
      <PLink to="/molecules">A page in this app</PLink>
      <PLink href="https://ui.nuxt.com" target="_blank">An external site</PLink>
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PSelect">
    <!-- The name starts with what is visible, so voice control can say either. -->
    <PSelect
      v-model="choice"
      :aria-label="`${choice}, show conversations`"
      :items="['Mine', 'Queue', 'AI', 'All']"
      class="w-56"
    />
  </ShowcaseSection>

  <ShowcaseSection name="PSkeleton">
    <div class="flex items-center gap-3">
      <PSkeleton class="size-10 rounded-full" />
      <div class="flex flex-col gap-2">
        <PSkeleton class="h-4 w-56" />
        <PSkeleton class="h-4 w-40" />
      </div>
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PSpinner">
    <div class="flex flex-wrap items-center gap-4">
      <PSpinner v-for="size in sizes" :key="size" :size="size" :label="`Loading, size ${size}`" />
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PStatusDot">
    <div class="flex flex-wrap items-center gap-4">
      <span v-for="color in colors" :key="color" class="flex items-center gap-2 text-sm">
        <PStatusDot :color="color" :label="color" />
        <span aria-hidden="true">{{ color }}</span>
      </span>
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PSwitch">
    <PSwitch v-model="enabled" label="Notifications" />
    <PSwitch label="Disabled" disabled />
  </ShowcaseSection>

  <ShowcaseSection name="PTextarea">
    <PTextarea
      v-model="note"
      aria-label="Note"
      placeholder="Write a note"
      :rows="3"
      autoresize
      class="max-w-md"
    />
  </ShowcaseSection>

  <ShowcaseSection name="PTimestamp">
    <dl class="flex flex-col gap-1 text-sm">
      <div v-for="format in formats" :key="format" class="flex gap-3">
        <dt class="w-24 text-muted">{{ format }}</dt>
        <dd><PTimestamp :value="then" :format="format" /></dd>
      </div>
    </dl>
  </ShowcaseSection>

  <ShowcaseSection name="PTooltip">
    <div>
      <PTooltip text="Send the reply" :kbds="['meta', 'enter']">
        <PButton variant="outline" color="neutral">Hover or focus me</PButton>
      </PTooltip>
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PSeparator">
    <PSeparator label="Or log in with" />
  </ShowcaseSection>

  <ShowcaseSection name="PPopover">
    <PPopover>
      <PButton color="neutral" variant="outline">Open popover</PButton>
      <template #content>
        <p class="p-3 text-sm">Panel content</p>
      </template>
    </PPopover>
  </ShowcaseSection>

  <ShowcaseSection name="PBrandMark">
    <div class="flex flex-wrap items-center gap-6">
      <PBrandMark mark="A" name="Acme Support" />
      <PBrandMark mark="A" name="Acme Support" variant="pill" />
      <PBrandMark mark="A" variant="emblem" />
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PGlyph">
    <div class="flex flex-wrap gap-4">
      <span v-for="glyph in glyphs" :key="glyph" class="flex items-center gap-2 text-sm">
        <PGlyph :name="glyph" />
        {{ glyph }}
      </span>
    </div>
  </ShowcaseSection>
</template>
