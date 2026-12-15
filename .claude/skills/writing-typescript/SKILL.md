---
name: writing-typescript
description: Use when writing or changing TypeScript in the kit, tokens or scripts, when pnpm typecheck or vue-tsc fails, when a declaration build fails with TS2742 or exposes an internal path, when tempted to add any, a cast or @ts-ignore, or when changing an exported type.
---

# TypeScript in this repository

TypeScript `~5.9`, checked by `vue-tsc` (plain `tsc` cannot read `.vue`). Settings are in `tsconfig.base.json` and stay on: `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `isolatedModules`, `moduleResolution: bundler`. No published skill was reused for this: these are the repository's own rules.

## What the settings mean in practice

- **`noUncheckedIndexedAccess`:** `list[0]`, `record[key]` and `match[1]` are `T | undefined`. Narrow, use `?.`, `??`, `.at()` with a check, or iterate. Do not silence it with `!` unless the line above proves it.
- **`verbatimModuleSyntax`:** types are imported with `import type { X }` or `import { type X }`. A plain import of a type is an error.
- **`isolatedModules`:** re-export types with `export type { X }`; no `const enum`.
- ESM only (`"type": "module"`): relative imports in Node scripts carry the file extension.

## Rules

- No `any` in anything exported. Prefer `unknown` and narrow.
- Model choices as string unions (`'ai' | 'queue' | 'me'`), not booleans or enums, and derive from data with `as const` and `keyof typeof`.
- Use `satisfies` to check a literal against a type without widening it (stories do: `satisfies Meta<typeof PX>`).
- View-model types the apps use live in `packages/ui-kit/src/types.ts` and are exported as types only.
- Document every exported prop, type and function: the text ends up in `components.json` and the API report.

## Casts that are deliberate here, and no others

| Cast                                         | Where                                             | Why                                                                       |
| -------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------- |
| `Impl as unknown as typeof UButton`          | A wrapper's `index.ts`                            | The wrapper declares no props; its public type is the Nuxt UI component's |
| `v-bind="$attrs as Record<string, unknown>"` | A wrapper's template                              | Lets `vue-tsc` accept components with required props                      |
| `component: PX as never`                     | Stories of wrappers around generic Nuxt UI inputs | Storybook's `Meta` cannot express the generic                             |

A new cast outside these patterns needs a comment saying why it is safe. Never `@ts-ignore`; `@ts-expect-error` only in a test that proves a type error, with a reason.

## Declarations are a product

`pnpm build` emits `.d.ts` for both packages, and apps type-check against them.

- **TS2742** ("inferred type cannot be named without a reference to ...pnpm..."): give the export an explicit type instead of letting it be inferred (`components.ts` types its registry as `Record<ComponentName, Component>` for this reason).
- A changed or removed exported type is a public API change: `pnpm api:report`, and a changeset (skill `releasing-kit-packages`).
- `pnpm check:packages` (publint and are-the-types-wrong) must stay clean. Its one ignored rule, "internal resolution error", is expected: the kit's types import `.vue` files.
- Nuxt UI's variant props (`size`, `color`) accept any string in plain Vue, because the theme types are generated only under Nuxt (`docs/known-issues.md`). Do not "fix" this with local unions on a wrapper.

## Verify

```powershell
pnpm typecheck
pnpm lint
```

`pnpm typecheck` builds the tokens and the kit first, because the apps and Storybook check against the built declarations.
