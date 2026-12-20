# Usability test of the documents: script

Written for: the person who runs the test (the facilitator). It closes the box "A person who did not build it onboards a tenant from the docs alone" in `plan/10`.

The aim is to find where the documents fail a newcomer. It is not a test of the person. If they get stuck, that is a result.

## Who

- **Tester:** a developer or designer who did not write or review these documents and has not onboarded a tenant. Someone who knows Nuxt or Vue is fine. One person at a time.
- **Facilitator:** someone who watches, keeps time and takes notes. The facilitator does not help. The author of the documents should not be the facilitator.

## Before

1. A clean clone of the repository, `pnpm install` done, and `pnpm build` done (about 5 minutes). Do this before the tester arrives, and do not count it.
2. Close every other document. The tester gets a link or a file to open: `docs/tenant-onboarding.md`. They may follow its links to `docs/theme-operations.md` and `docs/theming-nuxt.md`. They may run `theme-engine --help`. They may not read source code, ask anyone, or use an AI assistant.
3. Prepare the brief on a card (below). Do not explain the system.

## The brief to read out

> "Acme Outdoors wants to become a tenant. Their brand colour is teal `#0f766e`, they want a 12 px corner radius and the font Inter, and they have a small logo (use any simple SVG). Using only these documents, get their theme validated, approved, published and shown on the example app, then roll it back and publish it again. Say what you are thinking as you go. If you get stuck for more than five minutes, tell me and I will write it down. I cannot help."

## During

Write down, with the time on the clock:

| Time | What the tester was doing | What went wrong or was unclear | Which document and heading | Did they recover alone? |
| ---- | ------------------------- | ------------------------------ | -------------------------- | ----------------------- |

Also note:

- Every command they typed that failed, and the message.
- Every time they went to something other than the three documents.
- Every guess they made.
- Stop at 90 minutes, or when they finish.

## The test passes when

- They finish the whole path (validate, approve, publish, see it, roll back, publish again) with no help from the facilitator.
- Every stop of more than five minutes is written down, even if they recovered.

If they needed help, the documents are not finished. That is the finding the test exists to give.

## After

1. Fill in section 3 of `docs/pilot-record.md`: date, who, tenant, time, where they needed help, what was changed.
2. Fix each problem in the document where it arose. Do not explain it in a message instead.
3. Run the test again with a second person if there was a blocker.
4. Tick the box in `plan/10` only when someone finishes without help.
