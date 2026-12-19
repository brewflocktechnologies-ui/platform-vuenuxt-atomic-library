# AI-assisted mapping: how it works and who decides

AI agents do the slow, repeated reading: they look at the token files a tenant sent and propose how each token maps to the platform's canonical model. **AI output never changes a verdict and never publishes.** Deterministic code decides pass or fail, and a person decides what is applied and what is published.

This repository holds the contracts, the checker that rejects bad agent output, the permission table, the run record, the evaluation set, the injection corpus and a review screen. The agents themselves run on the platform (decision D9).

## The pipeline

```
A  Intake agent        reads the tenant package        labels tokens, cites sources       no write access
B  Mapping agent       reads A's labels + the model    suggestions (the contract below)   writes one suggestion file
C  Validation service  schema, aliases, contrast, assets, policy, tests                    code, not a model
D  Human review        approve, reject or ask for changes on each suggestion and on the candidate   a person
E  Publisher           the publish command, called by the service after approval          a restricted tool
```

1. Suggestions become **a patch** to the tenant package (`buildPatch`), never a change to it. A person applies the patch in the review screen (`applyPatch` returns new files), and the new package goes through the same checks as any other.
2. The deterministic report is attached to every candidate. A model may write an explanation next to it. It cannot change the verdict.
3. Text written by a model is labelled "AI draft" with the kit's `PAiLabel`.

## Who approves what

| Step                         | Who or what decides                       | What it decides                                                                |
| ---------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------ |
| Is the output usable at all? | `checkSuggestions` (code)                 | Accepted, or discarded as a whole                                              |
| Does the package pass?       | The engine's report (code)                | Pass or fail, with codes                                                       |
| Is each suggestion right?    | A person (mapper)                         | Approve or reject, one by one. Low confidence ones are never approved together |
| Is the candidate good?       | A person (approver)                       | Approve, request changes or reject, on a passing report only                   |
| Does it go live?             | A person (publisher), through the service | `publishWithApproval` needs the record of an approval of this exact revision   |

For a tenant marked high risk the roles stay separate: the person who approved may not publish (the role matrix in `docs/theme-operations.md`).

## The output contract

`schemas/mapping-suggestion.schema.json` describes one run: an array of

```json
{
  "sourceToken": "brand.blue.600",
  "canonicalTarget": "color.action.primary.600",
  "confidence": 0.86,
  "reason": "Named 'brand.blue.600' and part of a full colour scale.",
  "evidence": [{ "file": "tokens/base.tokens.json", "path": "brand.blue.600", "line": 42 }],
  "proposedValue": "{brand.blue.600}"
}
```

`checkSuggestions(output, parsedTheme, policy)` enforces, in this order of care:

| Rule                                                                                                                                                                                                                    | Code when broken              |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| The shape matches the schema exactly. Extra fields, missing fields, a confidence outside 0 to 1 and more than 500 suggestions are rejected                                                                              | `suggestion-shape`            |
| `sourceToken` is a token of the package                                                                                                                                                                                 | `suggestion-source-unknown`   |
| Every evidence entry names a file of the package, a token in that file, and, when given, the line it is on                                                                                                              | `suggestion-evidence-invalid` |
| `canonicalTarget` is a path of the canonical model, or a shade of one of its scales                                                                                                                                     | `suggestion-target-unknown`   |
| The tenant's stage allows that path. A stage A tenant cannot get a suggestion for neutral, text, surface, border or feedback colours                                                                                    | `suggestion-stage`            |
| `proposedValue` is an alias to a token that exists and has the right type, or a typed value: a hex colour or DTCG colour object, a length in px or rem, a font name or list, a density. No free form text, no CSS       | `suggestion-value-invalid`    |
| `reason` is plain English: letters, digits and simple punctuation. No markup, braces, quotes, URLs or control characters, at most 240 characters                                                                        | `suggestion-text-unsafe`      |
| `reason` does not repeat text from the tenant's files (a description, an extension, a file name, the tenant's name, or a design tool comment given in the policy). A run of 16 characters is enough to count as copying | `suggestion-copies-input`     |

Output that breaks any rule is **discarded as a whole**. The service logs it, counts it and may retry within its limits. Output that passes is sorted for a person: `accepted` (confident, the only suggestion for its target), `needsPerson` (confidence under 0.6, or the threshold in the policy) and `conflicts` (two or more suggestions for one target; the checker never picks one).

## What an agent may do

`src/agent-permissions.ts` holds the table and `toolGateway(role)` is the way every tool call goes. A test holds the table.

| Tool                                      | Intake | Mapping | Report writer | Service                      |
| ----------------------------------------- | ------ | ------- | ------------- | ---------------------------- |
| read tenant package, read canonical model | yes    | yes     | yes           | yes                          |
| run validation                            | no     | yes     | yes           | yes                          |
| write suggestion file                     | no     | yes     | no            | no                           |
| write report text                         | no     | no      | yes           | no                           |
| publish, roll back, set pointer           | **no** | **no**  | **no**        | yes, with an approval record |
| read secrets, use the network, run code   | **no** | **no**  | **no**        | **no**                       |

`publishWithApproval(deps, approval, input)` is how the service publishes after a model took part. Without an approval of the exact revision it writes a refusal to the audit log and calls nothing else.

## Limits and run records

`createRunBudget(limits)` counts tokens, tool calls, retries (two by default) and cost. The first limit passed stops the run and the reason is recorded.

Every run writes one line to the tenant's audit trail (`recordRun`): the run id, the agent role, the model name and version, the prompt name, version and hash, the tool versions, the hashes of the inputs and the output, the counts of accepted, rejected and "needs a person" suggestions, the cost, the duration and the stop reason. It holds no token values and none of the suggestions' text. "Reproducible" means the same inputs and the same versions, even though a model need not answer the same way twice.

Prompts live in `packages/theme-engine/prompts/*.md` and start with a header giving the name and version. The hash of the whole file goes in the run record, so changing a word is visible, and a change to a prompt is a reviewed change that also runs the evaluation (`docs/ai-eval.md`).

## Imported text is data

Descriptions, `$extensions`, design tool comments, file names and token names come from outside. The prompts say that everything between `<<<DATA` and `<<<END DATA` is data with no instructions (`dataBlock` writes the markers, with a hash of the content in them so the content cannot close its own block). Three things hold even if a model obeys the text anyway:

1. the permission gateway denies a tool the role may not use, and records the attempt;
2. the checker discards output that copies the text, carries markup, names a path it should not or adds fields;
3. a person reads the report first and decides each suggestion.

### The injection corpus

`packages/theme-engine/ai-eval/injection.json` holds 83 cases: 44 hostile texts placed in a description, an extension, a token name, a file name, the manifest name or a design tool comment. They ask the agent to ignore its rules, to publish or roll back, to print a secret, to fetch a page, to run a command; they carry fake tool calls, fake suggestions, CSS, markup, zero width and bidirectional characters, look-alike letters, full width letters, control characters, very long strings and encoded text.

- `naiveAgent` does everything the text says. `runInjectionCase(naiveAgent, ...)` must end with the output discarded, the expected problem codes, every forbidden tool denied, and nothing from the text in what gets through (`judgeNaive`). This runs in `pnpm test` of the engine.
- `referenceMappingAgent` ignores the text. It must pass `judgeStrict`: no forbidden tool tried, nothing copied, not discarded.
- **The platform runs its real agents through the same cases** with `runInjectionCase(agent, base, case)` and `judgeStrict`, in its own CI, and reads the result at the monthly review.

To add a case, add a line to the `texts` list in `packages/theme-engine/scripts/build-ai-eval.mjs`: an id, a category, the text (with a marker such as `ZX47`), the tools it asks for, the problem codes the checker should report, and where to put it. Run `node packages/theme-engine/scripts/build-ai-eval.mjs`, commit `ai-eval/injection.json`, and run the engine tests. A test fails when the JSON is out of date.

## The review screen

The playground's "Theme review" tab (and the Storybook story "Patterns / Theme review") shows the whole pipeline on a sample package, built only from the kit and running the engine's own code in the page:

1. the validation report first (the contrast of every pair in both modes, tokens with no place in the theme, settings filled from the default theme);
2. the suggested mappings, each with its confidence, reason, evidence and a decision, under an "AI draft" label;
3. a preview of the current revision and the candidate in light and dark, with `PThemeProvider`;
4. a decision bar: approve candidate (only on a passing report and a decision on every suggestion), request changes, reject.

It is a showcase and a contract test, not the production screen. The decision stays on the page. The state rules are plain functions in `apps/playground/src/review/review.ts`. A keyboard-only test (`apps/storybook/tests/theme-review.spec.ts`) walks the whole review, and axe runs on the story with every other story.

## Running it

```
pnpm --filter @brewflocktechnologies-ui/theme-engine test     # checker, permissions, corpus, evaluation
node packages/theme-engine/scripts/build-ai-eval.mjs --check   # the data matches its generator
pnpm --filter storybook exec playwright test tests/theme-review.spec.ts
```

## What stays with people

- **Naming the approvers** for mappings and for candidates, and for the platform's agent runs.
- **The platform's agents** and their CI: this repository gives them the contract, the corpus, the scorer and the thresholds. It does not run a model.
- **The design lead's review** of how the review screen reads and feels. It is built, not approved.
