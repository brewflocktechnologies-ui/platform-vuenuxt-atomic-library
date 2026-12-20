# RFC: Theme contract, version 1

**Status:** approved on 2026-12-20 by Madhusudan, as design system owner and as design lead (the names are in `docs/governance.md`). A change to this contract is a new version of this RFC.
**Package:** `@brewflocktechnologies-ui/theme-engine` (schemas in `packages/theme-engine/schemas/`, types in `src/contract.ts`).

## Why

Many tenants will use one component kit, each with their own look. Three things have to be fixed first, because every later step depends on them: what a tenant sends, what the platform understands, and what a browser is given. This RFC names those three formats, gives each a version, and sets the rules that stop them drifting.

## The three formats

| Format              | What it is                                                        | Version            | Schema or list                       |
| ------------------- | ----------------------------------------------------------------- | ------------------ | ------------------------------------ |
| **Tenant package**  | What a tenant submits: a folder or zip                            | `theme-package/1`  | `schemas/theme-package.schema.json`  |
| **Canonical model** | The platform's own vocabulary. The design system team owns it     | `1`                | `schemas/canonical-required.json`    |
| **Theme artefact**  | The immutable result of compiling. The only thing a runtime reads | `theme-artifact/1` | `schemas/theme-artifact.schema.json` |

### Tenant package

```
manifest.json            schema, tenantId, name, dtcg, tokens, mappings, density, assets
tokens/base.tokens.json  DTCG 2025.10, shared by both modes
tokens/light.tokens.json optional
tokens/dark.tokens.json  optional
assets/                  logo, favicon, fonts (woff2), icons are named, not uploaded
```

- Token files use the **DTCG 2025.10** format and no other. It is a Community Group format, not a W3C Recommendation, so the version is part of the manifest and a different value is refused (`dtcg-version-unsupported`).
- Colours are the strict 2025.10 colour object. A plain hex string is tolerated and produces a warning, because most design tools export hex.
- `mappings` lets a tenant that names things differently point a canonical path at one of their own tokens, for example `"color.primary.500": "{brand.blue.600}"`. Without it, the tenant's tokens must already use the canonical names.
- A tenant never sends CSS, JavaScript, a `ui` prop or an `app.config` fragment.

### Canonical model

Three layers, in one direction: **reference** (raw values) then **semantic** (roles such as `text.muted`) then an optional **component alias** layer. The paths a tenant must supply or have defaulted are listed in `canonical-required.json`, split into those allowed at stage A and those at stage B. Anything missing is filled from the Nuxt UI baseline and listed in the report as `defaulted`.

A change to this list is a new canonical version with a written migration. Old artefacts keep rendering.

### Theme artefact

A JSON document that holds only what the tenant changes: a path filled from the Nuxt UI default writes no variable, so an empty theme compiles to empty `vars`. It has: `schema`, `tenantId`, `name`, `revision`, `contract` (the canonical version), `stage`, `source.hash`, `density`, `vars` (CSS custom properties: `shared`, `light`, `dark`), `assets` (kind, path, `sha256-` hash, bytes) and `report` (mapped, defaulted, unknown, warnings). It contains no component code and no free-form CSS. A runtime turns `vars` into a stylesheet, and nothing else.

## Rules

1. **Versions are separate.** The package format, the canonical model, the artefact format and the kit each have their own version. A change in one does not force a change in the others unless it says so.
2. **Revision is a content hash.** Two compiles of the same input give the same `revision` (16 hex characters). Any change gives a new one. Nothing is edited in place, so a published revision can always be rolled back to.
3. **Cache identity** is `tenantId.revision.mode.assetVersion` (`cacheIdentity()` in the package). A shared cache or a log line uses it. `assetVersion` is part of the artefact, so it is covered by the revision.
4. **Unknown tokens are never dropped silently and never applied.** They are listed in `report.unknown`, each with a `token-unused` warning, and they count towards the source hash, so a tenant can see what was ignored. `$extensions` entries are kept on the token while parsing.
5. **Lifecycle:** `draft`, `parsed`, `mapped`, `policy-checked`, `previewed`, `approved`, `published`, `monitored`, `deprecated`. Only the platform service moves a theme between states, and `approved` needs a person. This repository defines the states and the checks, not the service.
6. **Policy stages.** The stage is chosen by the platform for each tenant (it is not in the manifest, because a tenant must not choose its own limits).
   - **Stage A**, allowed now: the primary colour scale, radius (0 to 16 px), font family from the approved list or an uploaded woff2 file with a licence, logo, icons from an allowed list, density.
   - **Stage B**, built and tested but off by policy: neutrals, secondary colour, feedback colours.
7. **Errors have stable codes** (`src/codes.ts`). Tools and tests depend on the code, never on the message text.
8. **Limits live in one place** (`ASSET_LIMITS` in `src/assets/`): archive size, file size, expansion ratio, font count.

## Not in this RFC

How a tenant hex colour becomes a full scale (Step 02), asset safety checks (Step 03), runtime and server rendering (Steps 04 and 05), the review screens (Step 08), and the platform service, roles and audit log (a separate service; see `plan/00` decision D9).

## Questions answered at approval

- **Who owns the canonical model, and who approves it?** Madhusudan, as design system owner and as design lead (`docs/governance.md`). Answered at approval.
- **Can a tenant ship a dark mode that differs from the generated one at stage A?** Yes, through `tokens/dark.tokens.json`, with the same checks. Answered at approval.

## Test fixtures

`packages/theme-engine/fixtures/` has three demo tenants (`northstar`, `trailhead`, `bloom`), an empty `baseline` that must compile to the Nuxt UI default, and one `broken/*` folder for each failure the engine has to catch. Each broken fixture names the code it must produce and the step that builds the check.

## Decisions made while building the engine (Step 02)

- **Primary shades.** A brand colour given as one colour is pinned to the shade closest in lightness, not forced to 500. `--ui-primary` points at that shade in light mode. In dark mode it points at the nearest lighter shade that keeps the contrast floors. A full scale a tenant supplies keeps Nuxt UI's 500 and 400.
- **Contrast floor.** Each pair must reach the kit default's ratio rounded down, capped at the WCAG need. Focus indicators are held to the smaller of 1.4 and the default's ratio, because Nuxt UI's own is under 3:1.
- **Hue guard.** A primary within 10 degrees of success, warning or error is refused. Info is exempt (amended after the first draft, which guarded it too and so refused the PRD demo blue #2548b8, 266 degrees, info is 260): blue is the most common brand colour, and an info message always has text and an icon. The fixtures use #3b43b8.
- **No size tokens yet.** Nothing a tenant may set at stage A or B changes a control size, so `target-size` is reserved and not checked.

## Decisions made while building the asset checks (Step 03)

- **One archive, one set of limits.** `ASSET_LIMITS` holds every number: 20 MB packed, 60 MB unpacked, an expansion ratio of 20, 200 files and 6 levels deep. The zip directory is read first, and the archive is refused on count, size, ratio, links, encryption or an odd compression method before one byte is expanded. After unpacking, each file is checked against the size and CRC-32 the directory declared. ZIP64 is refused.
- **Only three places.** A package holds `manifest.json`, files under `tokens/` (`.json`) and files under `assets/` (images, `.woff2`, `.json`). Absolute paths, `..`, backslashes, names that differ only by case, executables and scripts are refused.
- **SVG is rebuilt, not filtered.** The file is parsed and written again from an allow-list of elements and attributes. Scripts, `foreignObject`, animation, any `on*` attribute, `javascript:` values, doctypes, entities and CDATA refuse the whole file (`svg-forbidden`). Harmless extras (for example `<metadata>`) are removed with an `svg-cleaned` warning. External references are refused.
- **Raster files.** The type is read from the first bytes, never from the name or the declared type. PNG keeps only the picture chunks. WebP drops EXIF, XMP and colour profile chunks and clears the flags that announced them. Pictures larger than 4096 px on a side are refused. ICO is accepted for the favicon only, after the directory is checked.
- **Fonts.** woff2 only, at most 400 KB each, 6 files and 4 weights, and a declared size inside the file of 2 MB or less. Where a font reader is given (Node uses fontkit), the weight must match the file and the licence bits must allow embedding. The engine writes a fallback `@font-face` with `size-adjust` and the vertical overrides, matched to Arial, Times New Roman or Courier New, so the page does not jump when the font loads. `font-display: swap`, and a preload for the regular weight only.
- **Stored names.** Every kept file is stored as `<first 16 hex of its SHA-256>.<ext>`, with the full `sha256-` integrity in the artefact. A changed byte is a new name and a new revision.
- **Icons.** A tenant picks from the installed collection (`lucide`) for fixed slots (`assistant`, `brand`, `empty-state`, `inbox`). It cannot add a collection or a slot. Uploading its own icon files is **not** in this release, because the manifest format has no place for them. It needs a manifest change and a new RFC revision.
- **The kit repeats the logo and favicon limits.** An app that installs the kit should not also install the engine's parsers, so `branding.ts` keeps its own two constants and a test in the kit fails if they drift from `ASSET_LIMITS`.

## Decisions made while building the later steps (04 to 09)

These sit in other documents and are listed here so the contract is complete. Each is part of what was approved.

- **One theme per app, per request (Step 04).** The theme state belongs to an app, and on a server to one request, so nothing is shared between tenants. `<PThemeProvider>` draws a scope (`data-theme-scope`, a `light` or `dark` class and inline variables from the artefact). The kit checks every variable name and value against the same patterns as the engine before it writes one. One tenant per document is the production path. Scopes are for previews and admin screens (`docs/theming-vue.md`).
- **The tenant comes from a source the visitor cannot choose (Step 05).** The Nuxt module resolves the tenant on each request from the host name or a signed-in session, never from a query string or a header the visitor sends. It writes the stylesheet in the head with a nonce, takes the mode from a cookie, and falls back to the last known good revision and then to the baseline instead of showing a blank page (`docs/theming-nuxt.md`).
- **Components stay as they are (Step 06).** A tenant changes variables, never a component. The baseline tenant must match Nuxt UI exactly, and four tenants in both modes must pass axe, target size and rendered contrast.
- **Publishing is controlled (Step 08).** The lifecycle is a function with forbidden moves tested. Roles are data (`roles.json`). A revision is published only if a person approved that exact revision, the pointer moves by compare and set, a rollback moves it back, and every action is written to an audit log that holds no personal data. A store must pass the exported conformance suite (`docs/theme-operations.md`).
- **Agents suggest and never decide (Step 09).** An agent may write one suggestion file. If one suggestion fails the checks, the whole output is discarded. An agent cannot approve or publish (`docs/ai-operations.md`).
- **Gates (Step 07).** The checks that hold all of this are listed in `docs/quality-gates.md`. The engine's coverage threshold is 90% and is never lowered.
