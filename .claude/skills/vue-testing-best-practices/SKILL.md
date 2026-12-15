---
name: vue-testing-best-practices
description: Use when a Vitest or Vue Test Utils test in the kit is flaky, passes although the component is broken, breaks on every refactor, cannot find teleported overlay content, or needs to test a composable that uses lifecycle hooks or inject, and when deciding whether something belongs in a jsdom test or a browser test.
license: MIT
---

# Vue testing practices

General Vue testing gotchas, from the vuejs-ai `vue-testing-best-practices` skill. How tests are organised and run **in this repository** is skill `testing-kit-components`; read that first. Where a reference disagrees with it, the repository wins.

Fixed here, whatever a reference suggests: Vitest `^5.1` with **jsdom** (not happy-dom), `@vue/test-utils` `^2.6`, the shared setup in `packages/ui-kit/tests/setup.ts`, and Playwright `^1.66` against the built Storybook. Do not install another runner, environment or testing library.

| Symptom                                                                      | Read                                                                                    |
| ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Fails now and then; assertion runs before the DOM updates                    | [testing-async-await-flushpromises](reference/testing-async-await-flushpromises.md)     |
| Breaks whenever internals are refactored                                     | [testing-component-blackbox-approach](reference/testing-component-blackbox-approach.md) |
| A composable with `onMounted`, `inject` or a scope fails outside a component | [testing-composables-helper-wrapper](reference/testing-composables-helper-wrapper.md)   |
| Modal, popover or tooltip content is not in `wrapper`                        | [teleport-testing-complexity](reference/teleport-testing-complexity.md)                 |
| A snapshot keeps passing while behaviour is broken                           | [testing-no-snapshot-only](reference/testing-no-snapshot-only.md)                       |

Note for the kit: the HTML comparison between a wrapper and its Nuxt UI component is deliberate and is not the "snapshot-only" anti-pattern: it compares two live renders, not a stored file.

Anything that needs computed styles, layout, focus order or real pointer events is a Playwright spec in `apps/storybook/tests`, not a jsdom test and not Vitest browser mode.

Caveats for these files, which are unmodified upstream copies:

- Ignore every section that uses `@testing-library/vue`, jest-dom matchers (`toBeInTheDocument`), MSW, Cypress or Vue Final Modal: none is installed, and none is to be added for a test.
- `flushPromises` does not advance timers, whatever the async reference implies: use `vi.useFakeTimers()` or `vi.waitFor`.
- In the composables reference use only the "enhanced" helper: the first example provides after mounting, so its `inject` returns nothing.
- Examples are plain JavaScript. Under `noUncheckedIndexedAccess`, `wrapper.emitted('x')[0]` needs a check or `?.`.

## Source

- Origin: `skills/vue-testing-best-practices` in <https://github.com/vuejs-ai/skills>, branch `main`, commit `198f0cd8f7f9c0a3d9b566ccc16de6677519ee78` (skill version 1.0.0), copied 2026-12-15.
- Licence: MIT, Copyright (c) 2025 hyf0, SerKo. Full text in `LICENSE` beside this file.
- Changes: `SKILL.md` rewritten for this repository (fixed tool versions, pointer to `testing-kit-components`). Five of the 11 reference files are kept, unmodified; the browser-runner (it recommends happy-dom and an outdated Vitest browser configuration), set-up, Pinia, Suspense, async-component and "which E2E framework" references were left out because those choices are already made here.
