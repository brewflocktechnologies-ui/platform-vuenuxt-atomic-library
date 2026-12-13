# Accessibility release checklist

Done by the rotating **accessibility champion** for each release (a few hours). The automated gates (axe, contrast, target size, keyboard-only tasks) already ran in CI; this is what only a person can check.

Record the date, the kit version, the browsers and the result in the release pull request.

## Screen readers

Use the component showcase (`pnpm dev`, the Templates tab, `PInboxLayout` full screen) and the Storybook patterns. The five core inbox tasks run with the keyboard alone in `node scripts/pack-consumer.mjs` (the inbox in `scripts/consumer-app/`).

| Combination                        | Done |
| ---------------------------------- | ---- |
| NVDA with Firefox (Windows)        | [ ]  |
| NVDA or JAWS with Chrome (Windows) | [ ]  |
| VoiceOver with Safari (macOS)      | [ ]  |

For each, check:

- [ ] A new customer message is read once, politely ("Customer: …"), and your own reply is not read back.
- [ ] A handoff interrupts once ("Conversation handed to you by AI: …"); a second one within 5 seconds waits.
- [ ] Going offline is read assertively; "Back online" politely.
- [ ] The SLA timer does not read every second; "Reply due soon" and "Reply is overdue" are read once each.
- [ ] The AI draft is read once when complete, not for each word.
- [ ] The conversation list reads as a list with the selected row; arrow keys move the active row and it is read.
- [ ] The composer: the reply and private note buttons say which is on; the saved replies list is read as options; Enter sends.
- [ ] A private note is clearly a private note when read ("Private note").
- [ ] The command palette and the shortcut sheet are dialogs with a title; focus returns where it was.
- [ ] After a route change the new page title is read and focus is in the main area.

## Other checks

- [ ] **200% zoom and reflow** at 1280 px wide: nothing is cut off, no horizontal scrolling for text.
- [ ] **Forced colours** (Windows high contrast): every control, focus ring, badge and status is still visible.
- [ ] **Reduced motion** (OS setting on): the typing dots and the spinner stand still, and their text still says what is happening.
- [ ] **Keyboard only**: `node scripts/pack-consumer.mjs` passes (all five core tasks, with a visible focus every time).
- [ ] **Right to left** (toolbar Direction): the layouts mirror and nothing overlaps.
- [ ] **Dark mode and three tenant colours**: nothing disappears. Check the waived contrast pairs against their usage rules in `docs/contrast-audit.md`.

## Open issues

Triage issues with the `a11y` label. Any serious or critical one blocks the release.
