# Naming

| Item                           | Value                                                                      | Where it lives                                    |
| ------------------------------ | -------------------------------------------------------------------------- | ------------------------------------------------- |
| GitHub org (owner of the repo) | `brewflocktechnologies-ui`                                                 | `origin` remote                                   |
| npm scope                      | `@brewflocktechnologies-ui` (GitHub Packages requires it to equal the org) | package names, `.npmrc`, `.changeset/config.json` |
| Packages                       | `ui-tokens`, `ui-kit`, later `eslint-plugin-ds`                            | `packages/*`                                      |
| Component prefix               | `P` (`PButton`)                                                            | `packages/ui-kit/src/constants.ts` (`PREFIX`)     |
| CSS variable prefix            | `--p-`                                                                     | `packages/tokens/src/index.ts` (`CSS_VAR_PREFIX`) |
| Token extension namespace      | `ds`                                                                       | DTCG `$extensions.ds`                             |

Changing the scope later means editing package names, `.npmrc`, `.changeset/config.json`, the CI files and the `plan/` docs.
