# Design workflow and token sync

The repository leads and the design tool follows. Tokens are never edited in two places at once.

## Tool

Default (decision C2): **Figma**, with the official Nuxt UI Figma kit duplicated into the team space for the component shapes. Check that the kit covers Nuxt UI v4. The chat components (message bubble, composer, conversation list and the rest) are not in it: design them from the Nuxt UI parts. Penpot is the alternative (below).

## Repository to design tool

`pnpm tokens:build` writes two files in `packages/tokens/dist/`:

- `figma.tokens-studio.json`: Tokens Studio multi-set format (`primitives`, `light`, `dark`, with references kept as references).
- `figma.tokens.json`: W3C DTCG.

A designer imports one of them whenever a token release is published. Before choosing, do a one-hour spike with the DTCG variables import and with the Tokens Studio plugin, and write the winner at the end of this page. Figma's Variables REST API is likely limited to Enterprise plans, so do not plan on pushing variables automatically.

## Design tool to repository

A designer exports the token diff and opens a pull request that changes `packages/tokens/src/**`. The same checks run as for code (token validation, contrast, parity). Nothing flows back without a pull request.

## Drift check

The weekly `Token drift check` workflow compares `design/figma-export.json` (the designer's latest export, in Tokens Studio format, committed to the repository) with the generated `figma.tokens-studio.json`:

```sh
pnpm tokens:build && pnpm tokens:drift
```

It prints each token whose value differs, and each token that exists on only one side. On drift it opens or updates an issue labelled `token-drift` (the monthly review reads it). With no export committed yet it passes and says so, so the job is safe to enable before the first import.

## Flow for a new component

1. A `component-proposal` issue says what the screen needs and why no existing component does it.
2. The designer explores in Figma with the synced tokens, using the Nuxt UI parts.
3. Design review against `Principles` (Storybook). The decision is recorded on the issue.
4. Build in the kit with stories first, as `alpha` (`docs/component-checklist.md`). The Storybook preview for the pull request replaces a design handoff.
5. The design lead approves the visual baselines.
6. Promote through `beta` and `stable` (`docs/governance.md`).

## If Penpot is chosen

Plan a manual rebuild of the Nuxt UI look in Penpot, and a converter from the DTCG output to Penpot's token format (the Tokens Studio multi-set file is not Penpot's format). Estimate it separately.

## Decision record

| Question                         | Decision                                          |
| -------------------------------- | ------------------------------------------------- |
| Tool                             | Figma (default). Not confirmed by the design lead |
| Import route                     | Not chosen yet: run the spike above               |
| First `design/figma-export.json` | Not committed yet                                 |
