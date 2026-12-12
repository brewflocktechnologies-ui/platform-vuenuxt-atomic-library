# Design tool export

The designer commits `figma-export.json` here: the Figma variables exported in Tokens Studio format (the same
shape as `packages/tokens/dist/figma.tokens-studio.json`). The weekly drift check compares it with the repository.
Until the first import happens there is nothing to compare, and the check says so and passes.

See `docs/design-workflow.md`.
