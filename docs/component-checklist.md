# Component checklist (definition of done)

Create the skeleton with `pnpm generate <atoms|molecules|organisms|templates> <Name> [--wraps <NuxtUiFile>]`. It makes every file below and registers the component. Fill in what is marked.

A component is ready for review when every box is true. `pnpm docs:gate` checks the files; the CI gates check the rest.

## Looks exactly like Nuxt UI

- [ ] Built only from Nuxt UI components and Nuxt UI semantic utilities (`bg-elevated`, `text-muted`, `border-default`). No `ui` prop, no raw palette classes, no hard-coded colours, no custom shadows, radii or fonts. (`pnpm lint` enforces this.)
- [ ] Colours that Nuxt UI does not provide come from a design token (`var(--p-...)`, `bg-(--p-color-feedback-info)`), never a literal value.
- [ ] A wrapper of one Nuxt UI component is a pass-through (see `docs/wrapper-pattern.md`) and has a **parity story** in `apps/storybook/src/parity/`. The pixel gate must pass in light and dark, with zero difference.
- [ ] A component of your own (a composite) has visual baselines instead of a parity story (tag its stories `visual`).

## API

- [ ] Props, slots and events are typed. A composite declares its own props; use string unions, not booleans, where Nuxt UI would otherwise get a casted `false`.
- [ ] Required accessible names are required props (an icon button cannot exist without a `label`).

## Stories and tests

- [ ] Stories for every variant, size and state: loading, empty, error, long text, RTL and dark (use the toolbar for dark and RTL).
- [ ] The stories carry the tag `lifecycle:<stage>` (`alpha`, `beta`, `stable`, `deprecated`).
- [ ] `<Name>.test.ts`: a wrapper compares its HTML with Nuxt UI's for the same props; a composite tests its own behaviour.
- [ ] axe finds no serious or critical issue (the a11y gate runs on every story, light and dark).
- [ ] Interactive controls are at least 24 x 24 px or isolated (the target-size test).
- [ ] The keyboard map is written down and tested for anything beyond a native control.

## Documentation

- [ ] `<Name>.mdx`: when to use it, when not to, related components, accessibility, keyboard.
- [ ] An entry in `components.meta.json` with the right lifecycle (the generator adds it).
- [ ] A section in the showcase (`apps/playground/src/pages/`, the page for its layer).

## Release

- [ ] A changeset: `pnpm changeset`.
- [ ] `pnpm api:report`, and commit the change to `api/ui-kit.api.json` so the new API is reviewed.

## Lifecycle

Proposed, then Alpha (experimental export), Beta (used by a dashboard screen), Stable (this whole list), Deprecated (names its replacement; kept for a minor release and 30 days), Removed in the next major.
