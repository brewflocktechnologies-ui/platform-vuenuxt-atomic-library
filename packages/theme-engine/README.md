# @brewflocktechnologies-ui/theme-engine

Turns a tenant package (manifest, DTCG 2025.10 tokens) into a validated, immutable theme artefact and a stylesheet. No Vue, no DOM, no network.

```sh
theme-engine validate <dir> [--stage a|b] [--json]
theme-engine compile <dir> --out <dir>
theme-engine report <dir> [--against artifact.json]
```

```ts
import { compile, compileToCss } from '@brewflocktechnologies-ui/theme-engine'
import { readPackageDir } from '@brewflocktechnologies-ui/theme-engine/node'

const result = compile(readPackageDir('./tenant'))
if (result.ok) css = compileToCss(result.artifact) // or { selector: '[data-theme-scope="acme"]' }
```

The formats are described in `docs/rfc/theme-contract-v1.md`. Fixtures are in `fixtures/`; golden files change only with `UPDATE_GOLDEN=1 pnpm test`.
