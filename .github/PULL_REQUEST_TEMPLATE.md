## What and why

<!-- Link the proposal issue. -->

## Checklist

- [ ] Changeset added (`pnpm changeset`) for any change to `ui-tokens` or `ui-kit`
- [ ] Looks exactly like Nuxt UI: no `ui` prop, no theme overrides, no raw colours or palette classes
- [ ] Semantic or component tokens only
- [ ] Stories for every variant, size and state (loading, empty, error, long text, RTL, dark)
- [ ] Interaction test, axe clean, keyboard map documented
- [ ] Parity story (1:1 wrappers) or visual baselines (composites)
- [ ] Usage guidance and lifecycle badge
- [ ] Public API diff reviewed (breaking change needs a major changeset)

### Quality gates (all required in CI)

Lint · Types · Tests · Build · Tokens · Stories · Accessibility · Parity · Visual · Browser checks · Contrast · Package · Bundle (<45 KB gzip) · API report · Pack and run · Docs. Details: `docs/quality-gates.md`.
