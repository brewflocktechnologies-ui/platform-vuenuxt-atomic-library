---
name: create-adaptable-composable
description: Use when writing or changing a composable in packages/ui-kit/src/composables or theme that takes an input which may be a plain value, a ref or a getter, when choosing between MaybeRef and MaybeRefOrGetter, or when a composable stops reacting to a changed argument.
license: MIT
---

# Composables that accept reactive or plain inputs

Kit composables are public API (`packages/ui-kit/src/index.ts`), so an app must be able to pass a value, a ref or a getter without knowing which the composable prefers.

## Steps

1. Settle the purpose, inputs and outputs before writing.
2. Decide which inputs may be reactive.
3. Normalise them with `toValue()` or `toRef()` inside the reactive effect, never once at the top.
4. Return refs and functions; clean up in `onScopeDispose`.

## Which type

`MaybeRef` and `MaybeRefOrGetter` are exported by `vue` (`^3.5` here): import them, do not redeclare them.

| Input                                              | Type                                    |
| -------------------------------------------------- | --------------------------------------- |
| Read-only, may be derived                          | `MaybeRefOrGetter<T>`                   |
| The composable writes to it (two-way)              | `MaybeRef<T>`                           |
| A function value (callback, predicate, comparator) | Neither: it would be called as a getter |
| A DOM element target                               | `MaybeRefOrGetter<HTMLElement \| null>` |

- Need a reactive source (a watcher): `toRef(input)`.
- Need the current value inside an effect or function: `toValue(input)`.

## Examples

Read-only input:

```ts
import { toRef, watch, type MaybeRefOrGetter } from 'vue'

export function useDocumentTitle(title: MaybeRefOrGetter<string>) {
  watch(toRef(title), (value) => (document.title = value), { immediate: true })
}
```

Two-way input:

```ts
import { toRef, type MaybeRef } from 'vue'

export function useCounter(count: MaybeRef<number>) {
  const countRef = toRef(count)
  const add = () => countRef.value++
  return { add }
}
```

## In this repository

- No `any` in a public signature; give the generic a real type.
- A composable that touches `document` or `window` guards for their absence (`typeof document === 'undefined'`), as `useAnnouncer` does, so it can be imported in a test or a server-side validation.
- A new exported composable is a public API change: export it from `packages/ui-kit/src/index.ts`, test it beside the file (`useX.test.ts`), and follow skill `releasing-kit-packages`.

## Source

- Origin: `skills/create-adaptable-composable` in <https://github.com/vuejs-ai/skills>, branch `main`, commit `198f0cd8f7f9c0a3d9b566ccc16de6677519ee78` (skill version 17.0.0), copied 2026-12-15.
- Licence: MIT, Copyright (c) 2025 hyf0, SerKo. Full text in `LICENSE` beside this file.
- Changes: description rewritten as a trigger; the type utilities are imported from `vue` instead of redeclared with `any`; rules laid out as a table; examples tidied to this repository's formatting; the "In this repository" section added.
