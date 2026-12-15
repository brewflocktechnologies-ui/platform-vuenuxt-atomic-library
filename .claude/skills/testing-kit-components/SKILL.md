---
name: testing-kit-components
description: Use when writing or fixing a test or story for a kit component, when a parity, visual, a11y, target-size or stories-render Playwright check fails, when a Vitest comparison with Nuxt UI differs only by generated ids, or before saying a kit change is tested.
---

# Testing kit components

Two layers, and each proves something the other cannot.

| Layer              | Tool                                           | Where                                                             | Proves                                          |
| ------------------ | ---------------------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------- |
| Unit and component | Vitest 5, `@vue/test-utils`, jsdom             | `packages/ui-kit/src/**/<Name>.test.ts`, `packages/ui-kit/tests/` | Markup, behaviour, messages                     |
| Browser            | Playwright 1.66 against the built Storybook 10 | `apps/storybook/tests/`                                           | Pixels, axe, target size, keyboard, performance |

## Unit tests

`packages/ui-kit/tests/setup.ts` already installs a memory router and the Nuxt UI Vue plugin for every mount and unmounts after each test. Do not repeat that per file.

- **Wrapper:** mount `P<Name>` and `U<Name>` with the same props and require identical HTML. Vue and Reka UI number ids per instance, so normalise them first: copy `normalize` from `atoms/Badge/Badge.test.ts`.
- **Composite:** test its own behaviour: what each prop value renders, that state is never shown by colour alone (a label and an icon exist), keyboard handling, and that its text comes from messages (provide `platformUiOptionsKey` with a `messages` override, as in `molecules/OwnerBadge/OwnerBadge.test.ts`).
- jsdom has no layout. Components that measure take a fallback prop (the virtual list takes `viewportHeight`). Anything that depends on real layout is a browser test.
- Timers (the announcer's 5 second window, clocks): `vi.useFakeTimers()`.

```powershell
pnpm test                                                  # tokens build, every package, then the API-compat test
pnpm --filter @brewflocktechnologies-ui/ui-kit test        # the kit only
pnpm --filter @brewflocktechnologies-ui/ui-kit exec vitest run src/atoms/Badge
```

## Browser tests

They read the built Storybook, so build it first. Playwright needs its browser once: `pnpm --filter storybook exec playwright install chromium`.

```powershell
pnpm storybook:build
pnpm --filter storybook exec playwright test                          # everything
pnpm --filter storybook exec playwright test tests/parity.spec.ts     # one gate
```

| Spec                                                                           | Gate                                                                             |
| ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| `stories-render`, `selftest`                                                   | Every story renders with no error; a one-pixel difference must fail              |
| `parity`                                                                       | A wrapper is pixel-identical to its Nuxt UI twin, light and dark, zero tolerance |
| `visual`                                                                       | Stories tagged `visual` match their baseline                                     |
| `a11y`                                                                         | axe: no serious or critical issue on any story                                   |
| `target-size`                                                                  | Controls are 24 x 24 px or isolated                                              |
| `design-principles`, `performance`, `theme`, `contrast-rendered`, `docs-pages` | As named in `docs/quality-gates.md`                                              |

## Rules that are easy to break

- **Never create or update visual baselines on your machine.** They are made only by the `update-visual` workflow in the pinned Linux container; a baseline from Windows or macOS fails in CI. Until a composite has baselines, do not tag its stories `visual`.
- **Do not loosen a gate to pass it:** no tolerance above zero in `parity`, no axe rule switched off, no story removed from a list. A parity failure means the wrapper changed what Nuxt UI receives (skill `adding-kit-component`).
- A wrapper has a parity story in `apps/storybook/src/parity/`; a composite has stories for every variant, size and state instead.
- A fix starts with a test that fails without it.

If Storybook was not built or Playwright was not run, say which gates are unverified. CI (`.github/workflows/pr.yml`) runs all of them.
