---
'@brewflocktechnologies-ui/theme-engine': minor
'@brewflocktechnologies-ui/ui-kit': minor
---

Add AI-assisted mapping with human approval.

- theme-engine: the suggestion contract (`schemas/mapping-suggestion.schema.json`) and `checkSuggestions`, which discards output that is malformed, names an unknown token, file, line or path, goes past the tenant's stage, proposes anything but an alias or a typed value, carries markup, or copies text from the tenant's files. `buildPatch` and `applyPatch` turn accepted suggestions into a patch that a person applies. The agent permission table (`canCall`, `toolGateway`, `publishWithApproval`), run limits (`createRunBudget`), prompt versions (`promptInfo`, `dataBlock`) and run records written to the audit trail (`recordRun`, the `agent-run` audit action). The evaluation set, scorer, a reference agent and a naive agent, and the prompt injection corpus ship in `ai-eval/`; the prompts ship in `prompts/`. `contrastRows` lists every checked colour pair of an artefact. Tokens now keep their `$description` (`FlatToken.description`).
- ui-kit: texts for the theme review screen in `messages.ts`.
