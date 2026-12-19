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

## Theme review tab

The Theme review screen (`pnpm dev` in the playground, tab "Theme review", and the story Patterns / Theme review in Storybook) is where a person approves a tenant's theme. A keyboard test covers it in CI (`apps/storybook/tests/theme-review.spec.ts`: the report comes first, every status has text as well as an icon, the whole review works with the keyboard alone, asking for changes is always possible, each decision is announced). This is the pass a person does as well.

Keyboard only, then once with each screen reader above:

- [ ] Tab order follows the reading order: the validation report, the suggested mappings, the preview, then the decision bar.
- [ ] Every suggestion can be approved, rejected or left undecided with the keyboard. Focus stays where you were after a decision.
- [ ] "Approve candidate" stays disabled while suggestions still need a decision, and the screen says so in words ("suggestions still need a decision"), not only with a disabled button. "Approve confident suggestions" leaves the ones that need a person.
- [ ] Each status (for example "Needs a person" and "Not decided") is read as text. Colour is never the only signal.
- [ ] Each decision is announced once, politely, and not for every suggestion that was already decided.
- [ ] Text written by an AI is read as an AI draft ("AI draft").
- [ ] The preview shows the candidate in light and dark. Moving through it with the keyboard does not trap focus.
- [ ] At 200% zoom and in forced colours the report, the suggestions and the decision bar are all usable.

## Tenant matrix

The matrix stories show a button, a badge, a text field and a card in the baseline and each test tenant (`northstar`, `trailhead`, `bloom`), in light and dark mode (Storybook toolbar: Tenant, and the matrix stories of each component). CI checks axe, target size at both densities, contrast no worse than the baseline, hover, forced colours and reduced motion. A person checks:

- [ ] In each tenant and mode, a focused control has a visible focus ring that you can see against its background.
- [ ] A disabled control and an error state in a text field are still told apart without colour (an icon or text as well).
- [ ] The tenant's font loads without the text jumping when it arrives.
- [ ] The visual baselines in `apps/storybook/tests/__screenshots__` look right to the design lead. This is the approval of the baselines (`docs/governance.md`). CI cannot give it.

## Other checks

- [ ] **200% zoom and reflow** at 1280 px wide: nothing is cut off, no horizontal scrolling for text.
- [ ] **Forced colours** (Windows high contrast): every control, focus ring, badge and status is still visible.
- [ ] **Reduced motion** (OS setting on): the typing dots and the spinner stand still, and their text still says what is happening.
- [ ] **Keyboard only**: `node scripts/pack-consumer.mjs` passes (all five core tasks, with a visible focus every time).
- [ ] **Right to left** (toolbar Direction): the layouts mirror and nothing overlaps.
- [ ] **Dark mode and the test tenants** (see the tenant matrix above): nothing disappears. Check the waived contrast pairs against their usage rules in `docs/contrast-audit.md`.

## Open issues

Triage issues with the `a11y` label. Any serious or critical one blocks the release.
