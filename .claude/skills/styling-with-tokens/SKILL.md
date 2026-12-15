---
name: styling-with-tokens
description: Use when writing or changing classes, colours, spacing, radius, shadow or fonts in a kit component, when adding or changing a design token in packages/tokens, when a ds/* ESLint rule fails (no-ui-prop, no-palette-classes, no-hardcoded-color, no-arbitrary-style, token-usage, no-theme-override), or when a token-based class has no effect in Storybook or an app.
---

# Styling with tokens

The kit must look exactly like Nuxt UI, in light and dark. Styling is therefore a short allow-list, enforced by `@brewflocktechnologies-ui/eslint-plugin-ds` (`packages/eslint-plugin`) through `pnpm lint`.

## Allowed

- Nuxt UI's own props: `color`, `variant`, `size`.
- Nuxt UI semantic utilities: `bg-default`, `bg-muted`, `bg-elevated`, `text-muted`, `text-dimmed`, `border-default`, `text-primary`, `text-error` and the like.
- A kit token where Nuxt UI has no equivalent: `var(--p-color-text-muted)`, `bg-(--p-color-feedback-success)`, `h-(--p-conversation-row-height)`.
- Layout utilities (flex, grid, gap, padding from the Tailwind scale).

## Never

| Not this                                                        | Rule                                    |
| --------------------------------------------------------------- | --------------------------------------- |
| The `ui` prop, `app.config` component overrides                 | `ds/no-ui-prop`, `ds/no-theme-override` |
| Raw palette classes: `bg-red-500`, `text-slate-600`             | `ds/no-palette-classes`                 |
| Literal colours: hex, `rgb()`, `oklch()`                        | `ds/no-hardcoded-color`                 |
| Arbitrary values, custom shadows, radii, fonts: `rounded-[7px]` | `ds/no-arbitrary-style`                 |
| A `--p-*` variable that does not exist                          | `ds/token-usage`                        |

Primitives (`--p-color-slate-500`) are never emitted: only semantic and component tokens exist as CSS variables. The list of real tokens is `packages/tokens/dist/docs.json`, built by `pnpm tokens:build`.

An exception needs an issue and the design system owner's approval, in exactly this form (`ds/exception-format`), and the repository budget is 10 (`pnpm ds:exceptions`):

```ts
// eslint-disable-next-line ds/<rule> -- ds-exception: #<issue> <reason>
```

Do not add one to get a check green. Fix the styling or propose a token.

## Adding or changing a token

Tokens are authored as W3C DTCG 2025.10 JSON in `packages/tokens/src`, and everything else is generated. Never edit `packages/tokens/src/generated` or `dist`.

| Tier                 | Folder                                                                    | May reference       |
| -------------------- | ------------------------------------------------------------------------- | ------------------- |
| Primitive            | `primitives/`                                                             | literal values only |
| Semantic             | `semantic/` (colours split into `color.light.json` and `color.dark.json`) | primitives          |
| Component and domain | `component/`, `chat/`                                                     | semantic            |

1. Start from a `token-change` issue (`docs/governance.md`).
2. Add the token with `$type`, `$value` and `$description`. A colour needs both a light and a dark value. A token that mirrors a Nuxt UI variable names it in `$extensions.ds.nuxtUi`.
3. Run:

   ```powershell
   pnpm tokens:build
   pnpm --filter @brewflocktechnologies-ui/ui-tokens validate
   pnpm --filter @brewflocktechnologies-ui/ui-tokens test
   ```

   The test also measures contrast (4.5:1 text, 3:1 interface parts) and checks parity with Nuxt UI's own CSS. A failing pair is fixed, not waived: a waiver in `packages/tokens/src/a11y-waivers.json` needs the owner and design lead.

4. A new or renamed token changes the public API: skill `releasing-kit-packages`.

## When a class does nothing

Tailwind only generates the classes it can see. Storybook needs `@source` for the kit's source, and an app needs `@source` on the kit's `dist` (`docs/consuming.md`). A token utility that works in a unit test but not in the browser is usually this.

Tenant brand colours are applied at runtime by `applyTenantTheme` as inline `--ui-color-primary-*` on `:root`. Only the palettes in `allowedPrimaryPalettes` are accepted. A component never reads the tenant's colour itself: it uses `color="primary"`.
