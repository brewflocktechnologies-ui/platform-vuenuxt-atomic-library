---
name: adding-kit-component
description: Use when adding, renaming or changing a P* component in packages/ui-kit (atom, molecule, organism or template), when deciding between a pass-through wrapper and a composite, or when pnpm docs:gate, the api-report job or the ds/atomic-boundaries rule fails after a component change.
---

# Adding or changing a kit component

A component is seven things, not one file: the `.vue`, `index.ts`, stories, usage page, test, registry entries and a showcase section. The generator makes all of them; hand-made components fail `pnpm docs:gate`.

## Choose the kind first

| Kind          | When                                                             | Rule that breaks silently                                                                                                                                                                                                                                                                                                    |
| ------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Wrapper**   | It maps 1:1 to one Nuxt UI component                             | Declares **no props**. `inheritAttrs: false`, `v-bind="$attrs"`, slots forwarded by name, public type cast to `typeof U<Name>` in `index.ts`. Adding a prop, a `class` or `defineProps<XProps>()` changes what Nuxt UI receives (absent booleans become `false`) and breaks pixel parity. Pattern: `docs/wrapper-pattern.md` |
| **Composite** | It adds structure or chooses between options Nuxt UI already has | Declares its own props. Use string unions, not booleans, for anything forwarded to Nuxt UI. Required accessible names are required props                                                                                                                                                                                     |

Layer: atoms, then molecules, organisms, templates. A lower layer never imports a higher one (`ds/atomic-boundaries`).

## Steps

1. Scaffold. Never copy a folder by hand:

   ```powershell
   pnpm generate atoms Tooltip --wraps Tooltip   # wrapper around UTooltip
   pnpm generate molecules OwnerBadge            # composite stub
   ```

   It also registers the component in the layer `index.ts`, `components.meta.json`, `resolver.ts`, and for a wrapper writes a parity story in `apps/storybook/src/parity/`. It never overwrites an existing component.

2. Import Nuxt UI by explicit path: `@nuxt/ui/components/Button.vue`. Auto-import does not reach into `node_modules`.
3. Style only as skill `styling-with-tokens` allows. Text the component shows goes in `packages/ui-kit/src/messages.ts` (skill `kit-accessibility-and-content`).
4. Mark each piece an app may need to skin with `data-part="<name>"` on the element (see `molecules/AgentCard/AgentCard.vue`). Apps style those; they must not reach Nuxt UI `data-slot`s.
5. Fill the usage page `<Name>.mdx`: when to use, when not, related, accessibility, keyboard. Placeholder text fails the `components.json` test.
6. Stories for every variant, size and state (loading, empty, error, long text), tagged `lifecycle:<stage>`. The tag, the `**Lifecycle:**` line in the `.mdx` and `components.meta.json` must agree. New components start `alpha` (the generator writes `beta`: change all three).
7. Tests: skill `testing-kit-components`.
8. Add a section to the showcase page for its layer in `apps/playground/src/pages/`.
9. Release bookkeeping: skill `releasing-kit-packages` (changeset and `pnpm api:report`).

Full definition of done: `docs/component-checklist.md`.

## Traps already hit here

- A template that starts with an HTML comment becomes a fragment, and `wrapper.attributes()` in a test reads the comment. Keep comments inside the root element or in the script.
- Template refs in `<script setup>` must be top-level variables named like the `ref` attribute.
- A hand-made `<button>` or `<input>` trips `ds/no-imitation-html`. Compose `UButton`, `UInput` and the rest.
- Stories: `export default` must be an object literal. Wrappers of generic Nuxt UI inputs are typed loosely (`component: PX as never`).
- `PLink` is a router link. A same-page anchor such as a skip link is a plain `<a>`.

## Verify

```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm docs:gate
```

For anything visible also run `pnpm storybook:build`, then `pnpm --filter storybook exec playwright test`. If a gate was not run, say so.
