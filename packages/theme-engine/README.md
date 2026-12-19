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

## Assets

`validate` and `compile` also check everything besides tokens: logos, favicon, fonts and icons. Files are cleaned (SVG rebuilt from an allow-list, PNG and WebP metadata removed) and stored under a hash of their content. See `docs/rfc/theme-contract-v1.md` for the rules and `src/assets/limits.ts` for the numbers.

```ts
import { checkArchive, ASSET_LIMITS } from '@brewflocktechnologies-ui/theme-engine/assets'

const unpacked = checkArchive(zipBytes) // reads the zip directory first; a zip bomb is refused without unpacking
if (unpacked.ok) compile(unpacked.files, { fontReader: nodeFontReader }) // nodeFontReader is in /node
```

`theme-engine compile` writes `<tenant>.artifact.json`, `<tenant>.css`, `<tenant>.fonts.css` (when there are fonts) and the cleaned files in `assets/`.
