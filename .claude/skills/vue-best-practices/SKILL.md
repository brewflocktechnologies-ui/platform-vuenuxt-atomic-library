---
name: vue-best-practices
description: Use when writing or reviewing a Vue single-file component or composable in the kit, when deciding where state lives or how components talk (props, events, v-model, slots, provide/inject), when forwarding attributes or slots through a wrapper, when a value stops being reactive or a watcher misfires, or when splitting a component that has grown.
license: MIT
---

# Vue 3 practices for the kit

Vue `^3.5`, Composition API, `<script setup lang="ts">` only. No Options API, no JSX, no SSR. This is the vuejs-ai `vue-best-practices` skill, cut down and adapted; **where a reference disagrees with this repository's rules, the repository wins.**

## Principles

- One source of truth; derive the rest with `computed`.
- Props down, events up. `v-model` (`defineModel`) only for a real two-way contract.
- Split by responsibility, not by line count. A single-use component or composable is fine when it hides real complexity.
- Side effects in watchers, with cleanup on unmount.

## Rules specific to this repository

- **A pass-through wrapper is the exception to "type your props".** It declares none, sets `inheritAttrs: false` and binds `$attrs`, so Nuxt UI receives exactly what the caller passed (skill `adding-kit-component`, `docs/wrapper-pattern.md`). Read [component-fallthrough-attrs](references/component-fallthrough-attrs.md) and [component-slots](references/component-slots.md) before touching one.
- A composite declares typed props with `defineProps<{...}>()` and `withDefaults`, events with `defineEmits<{ name: [payload] }>()`. Prefer string unions to boolean props: an absent boolean becomes `false` and is forwarded.
- Every prop has a doc comment: it becomes the props table in `components.json` and Storybook.
- `defineOptions({ name: 'P<Name>' })` on every component.
- Composables are library-grade: skill `create-adaptable-composable`. Shared services already exist (`useMessages`, `useAnnouncer`, `useShortcuts`, `useNow`, the theme composables): use them, do not write a second one.
- State that a second instance of the app would not share must not live in a module-level variable, except the deliberate singletons (the announcer, the shortcut registry).
- Clean up: listeners, timers, observers and `matchMedia` subscriptions are removed in `onScopeDispose` or `onBeforeUnmount`.
- No `v-html`. Customer and app text is rendered as text.
- Template refs are top-level `<script setup>` variables named like the `ref` attribute (or `useTemplateRef`).
- A template must not start with an HTML comment: it turns the root into a fragment.
- TypeScript is strict with `noUncheckedIndexedAccess` and `verbatimModuleSyntax`: use `import type`, handle `undefined` from index access, no `any` in the public API.

## References

Read the first four before a non-trivial component or refactor; the rest when the task calls for them.

| Topic                                                      | Read                                                                     |
| ---------------------------------------------------------- | ------------------------------------------------------------------------ |
| `ref`, `reactive`, `computed`, watchers, losing reactivity | [reactivity](references/reactivity.md)                                   |
| SFC order, template safety, `v-if` and `v-for`             | [sfc](references/sfc.md)                                                 |
| Props, emits, `v-model`, provide/inject                    | [component-data-flow](references/component-data-flow.md)                 |
| Composable design and ownership                            | [composables](references/composables.md)                                 |
| Slots and scoped slots                                     | [component-slots](references/component-slots.md)                         |
| Forwarding attributes and listeners                        | [component-fallthrough-attrs](references/component-fallthrough-attrs.md) |

Caveats for these files, which are unmodified upstream copies:

- `reactivity.md` says to always use `shallowRef` for primitives: that is the author's preference, not a rule here. Its example that fetches inside a `watch`, and the request-state composable in `composables.md`, are not how server data is loaded (TanStack Query in the app; the kit does not fetch).
- `sfc.md` shows `v-html` with a sanitiser as acceptable: here it is not used at all. Its scoped styles with literal sizes and colours, and its `:style` bindings, are against the styling rules: use utilities and tokens.
- `component-slots.md` types slots with `any`: give them real types.
- Some examples are plain JavaScript or omit `lang="ts"`. Write TypeScript.

## Before finishing

- Behaviour works and is tested (skill `testing-kit-components`).
- State has one owner and a clear lifetime; effects clean up.
- Public props, events and slots are typed and documented, and internals are not exposed.
- No optional Vue feature was added that the requirement did not ask for.

## Source

- Origin: `skills/vue-best-practices` in <https://github.com/vuejs-ai/skills>, branch `main`, commit `198f0cd8f7f9c0a3d9b566ccc16de6677519ee78` (skill version 19.1.0), copied 2026-12-15.
- Licence: MIT, Copyright (c) 2025 hyf0, SerKo. Full text in `LICENSE` beside this file.
- Changes: `SKILL.md` rewritten: the "MUST be used" trigger and the forced reading of four references on every task were replaced by a task-based description and table; the kit's own rules were added. Six of the 22 reference files are kept, unmodified; the Teleport, async-component, animation, KeepAlive, Suspense, directive, render-function, plugin, state-management and performance references were left out.
