# Wrapper pattern

Every kit component that maps one-to-one to a Nuxt UI component is a **typed pass-through wrapper**. It adds a stable import path and a place for kit structure. It never changes the look.

## The pattern

`packages/ui-kit/src/atoms/Button/Button.vue`:

```vue
<script setup lang="ts">
import { computed, useSlots } from 'vue'
import UButton from '@nuxt/ui/components/Button.vue'

defineOptions({ name: 'PButton', inheritAttrs: false })
const slotNames = computed(() => Object.keys(useSlots()))
</script>

<template>
  <UButton v-bind="$attrs as Record<string, unknown>">
    <template v-for="name in slotNames" :key="name" #[name]="slotData">
      <slot :name="name" v-bind="slotData ?? {}" />
    </template>
  </UButton>
</template>
```

`packages/ui-kit/src/atoms/Button/index.ts`:

```ts
import type UButton from '@nuxt/ui/components/Button.vue'
import Impl from './Button.vue'

export const PButton = Impl as unknown as typeof UButton
```

- **No props are declared.** `inheritAttrs` is off and `$attrs` is bound explicitly, so every prop, listener and `class` reaches `UButton` unchanged. (The explicit binding also lets `vue-tsc` accept components with required props, such as `UIcon`'s `name`.)
- **The public type is `typeof UButton`.** Consumers get Nuxt UI's own prop, slot and event types, with no drift when Nuxt UI changes them.
- **Slots** are forwarded by name with their scope.
- **Import Nuxt UI explicitly** (`@nuxt/ui/components/Button.vue`). Auto-import does not reach into `node_modules`.

## Why not `defineProps<ButtonProps>()`

I tried it first. It compiles (the Vue compiler resolves `ButtonProps` from `@nuxt/ui`), but Vue turns every absent boolean prop into `false` and sends it to Nuxt UI (`external`, `prefetch`, `exact`, `loadingAuto`, ...). That is not the same call a consumer makes with `<UButton>`, so the output can differ. The pass-through wrapper avoids it.

## How it is checked

- `packages/ui-kit/tests/button.parity.test.ts` mounts `PButton` and `UButton` with the same props and requires identical HTML: 7 colours x 6 variants, plus loading, disabled, block, icon, link, square, slots, `class` and click events. Adding a `class` to the wrapper makes 44 of the 45 tests fail (checked).
- Step 04 adds the pixel gate in a real browser.

## Limits and what to do about them

| Limit                                                                       | Handling                                                                                                         |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `vue-component-meta` sees no props on the wrapper (only Vue's generic ones) | Step 11 reads the props table from the Nuxt UI component the wrapper wraps (`wraps` field in `components.json`)  |
| Template refs: `ref.value` is the wrapper instance, not `UButton`           | Expose what is needed with `defineExpose` when a component actually needs it                                     |
| Wrappers that add structure (composites such as `POwnerBadge`)              | Declare their own props normally. They compose Nuxt UI components and choose between options Nuxt UI already has |

## Making one

`pnpm generate atoms Tooltip --wraps Tooltip` creates the wrapper, its stories, usage page, test and parity story, and registers it. The 12 wrappers in `atoms/` were made with `pnpm generate --spec tools/specs/atoms.json`.

## Composites (a component of your own)

A component that is not a 1:1 wrapper (`PIconButton`, `PSpinner`, `PStatusDot`, `PTimestamp`) declares its own props. It composes Nuxt UI components and chooses between options Nuxt UI already has, and it gets visual baselines instead of a parity story. Keep boolean props out of the declared set, or Vue sends `false` for them when they are absent.
