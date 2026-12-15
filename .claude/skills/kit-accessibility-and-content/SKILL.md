---
name: kit-accessibility-and-content
description: Use when a kit component shows text, announces a change to screen readers, adds a keyboard shortcut, shows a status, owner or SLA, adds an animation or an icon-only control, when messages.test.ts or the a11y or target-size check fails, or before saying a component is accessible.
---

# Accessibility and wording in the kit

Target: WCAG 2.2 AA. axe checks every story, but it cannot find most of the rules below.

## Text

- Every text the kit shows by itself is a key in `packages/ui-kit/src/messages.ts`, read with `useMessages().t('key', { placeholders })`. No literal user-facing string in a component: apps translate by passing `messages` to `PlatformUI`.
- Style, enforced by `messages.test.ts`: sentence case, no exclamation mark, no "please", "oops" or "sorry", no internal jargon (payload, event, webhook, null), known placeholders only.
- Text an app supplies (a title, a customer's message) arrives as a prop or slot and is rendered as text. Never `v-html`.

## Announcements

- **Never add `aria-live` to a component.** Call `announce(text, 'polite' | 'assertive')` from `composables/useAnnouncer`. It owns the only two live regions, so nothing is read twice. Assertive is for handoffs and lost connection; at most one is read every 5 seconds.
- Toasts go through `usePlatformToast().notify()` and are not announced again: Nuxt UI's toaster is already a live region.
- Streaming or fast-changing content is `aria-live="off"` while it changes and announced once when complete (see `organisms/AiDraftPanel`, `organisms/ChatThread`).
- Page changes: `usePageAnnouncer().announcePage(title)`.

## Signals and controls

- Never colour alone. Owner, author, status, presence and SLA each carry text and an icon. Test it (the grayscale story in `molecules/OwnerBadge`).
- Every control has an accessible name. An icon-only control takes a required `label` prop (`atoms/IconButton`).
- Pointer targets are at least 24 x 24 px, or isolated by spacing (`target-size.spec.ts`).
- Every animation and transition stops under `prefers-reduced-motion`.
- Focus stays visible. Do not remove Nuxt UI's focus ring.

## Keyboard

- Register shortcuts with `useShortcuts()`. `PShortcutSheet` reads the same registry, so a shortcut handled any other way is missing from the sheet. Nothing fires while typing in a field unless the shortcut asks for it.
- Anything beyond a native control has its keyboard map written in the usage page (`<Name>.mdx`) and tested.
- Composite widgets follow the ARIA pattern Reka UI already implements. Prefer the Nuxt UI component over hand-written roles.

## What automation does not cover

The screen-reader pass is manual, once per release: `docs/accessibility-release-checklist.md`. Passing axe is not "accessible". Say which of the above you checked and how.
