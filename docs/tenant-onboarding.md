# Tenant onboarding

For a tenant's designer. You do not need to write code. You prepare a small folder of files, check it with one command, and send it to the platform team. They review it, and if it passes they publish it. Your brand then shows in the product: colour, corner radius, font, density, logo, favicon and a few icons.

This page describes what the platform accepts today. It is not a promise about what comes later. Where something is not decided, the page says so.

## What you can change today

The platform runs the first stage of theming (stage A). These are the things you can change:

- the primary (brand) colour
- the corner radius (0 to 16 px)
- the font family, from an approved list or from a font file you upload with its licence
- the density: `comfortable` or `compact`
- the logo (light and, if you have one, dark) and the favicon
- up to 40 icons, from the Lucide set, for four named places (`assistant`, `brand`, `empty-state`, `inbox`)

The next stage (stage B) covers neutral colours, a secondary colour and the feedback colours (success, info, warning, error). It is built and tested, but it is switched off. The platform decides which stage applies, not your folder. If your folder contains stage B tokens, or maps one, the check reports the error `policy-stage` and names the path to remove.

You cannot send CSS, JavaScript, component changes or new components. To ask for more, see "Asking for something else" at the end.

## What to send

One folder:

```
manifest.json
tokens/
  base.tokens.json      your values, in DTCG format (2025.10)
  light.tokens.json     optional, only for light mode overrides
  dark.tokens.json      optional, only for dark mode overrides
assets/
  logo.svg              the logo
  favicon.svg
  fonts/*.woff2         only if you use your own font
```

You can send it as a folder or as a zip. A zip may be at most 20 MB, expand to at most 60 MB, hold at most 200 files and nest folders at most 6 deep.

### The manifest

`manifest.json` says what is in the folder. This one is the Northstar test theme from `packages/theme-engine/fixtures/northstar`:

```json
{
  "schema": "theme-package/1",
  "tenantId": "northstar",
  "name": "Northstar Finance",
  "dtcg": "2025.10",
  "tokens": { "base": "tokens/base.tokens.json" },
  "density": "comfortable",
  "assets": {
    "logo": { "light": "assets/logo.svg" },
    "icons": [{ "slot": "brand", "id": "i-lucide-landmark" }]
  }
}
```

- `tenantId`: lower-case letters, digits and hyphens, 3 to 40 characters, starting and ending with a letter or digit.
- `name`: up to 80 characters.
- Every path starts with `tokens/` or `assets/`. A path that goes up a folder (`..`) is refused.

### The tokens

Tokens are written in the DTCG 2025.10 format. A colour is an object, not a hex string. The hex value is written next to it so a person can read it:

```json
{
  "color": {
    "$type": "color",
    "action": {
      "primary": {
        "$value": {
          "colorSpace": "srgb",
          "components": [0.2314, 0.2627, 0.7216],
          "alpha": 1,
          "hex": "#3b43b8"
        }
      }
    }
  }
}
```

A plain hex string (`"#3b43b8"`) is accepted, with the warning `color-hex-string`. Prefer the object.

Stage A needs these five values. The check reports a missing one.

| Path                     | What it is                                                        |
| ------------------------ | ----------------------------------------------------------------- |
| `color.action.primary`   | The brand colour                                                  |
| `shape.radius.md`        | The corner radius, 0 to 16 px                                     |
| `typography.family.sans` | The main font, as a list: the font, then fallbacks                |
| `typography.family.mono` | The code font                                                     |
| `density.default`        | Set with `"density"` in the manifest (`comfortable` or `compact`) |

The test themes in `packages/theme-engine/fixtures/` are inputs for tests. They are not examples of good brand work.

## Your brand colour becomes a scale

You give one colour. The platform builds a scale of eleven shades (50 to 950) from it, using the average lightness and colour strength of the Tailwind scales. Your colour is kept exactly: it takes the shade of the scale that is closest to it in lightness (a dark brand colour may land on 700, a light one on 400), and the other shades follow from it.

- In light mode your colour is the one used for buttons and links.
- In dark mode the platform uses the nearest lighter shade that passes the contrast checks, because dark surfaces need lighter colours. If none passes, it uses the nearest step and the check reports the failure.

You do not choose the other shades. (If a scale of all eleven colours is supplied, the platform uses it as given: the 500 shade in light mode and the 400 shade in dark mode, as Nuxt UI does. Stage A is meant for one colour.) If your brand guide needs exact values for each shade, ask for it as a proposal (see the end of this page). Stage A does not allow it.

## Why a blue brand colour can be refused

The platform keeps the brand colour at least 10 degrees of hue away from the colours that mean success, info, warning and error. Otherwise a brand button and an info message would differ only in a shade, and colour alone must never be the difference.

This means some blues are refused. For example, `#2548b8` is too close in hue to the info colour. The check says:

```
error hue-too-close: The primary colour is too close in hue to info. Colour is the only
difference between a brand action and info, so choose a hue at least 10 degrees away.
[color.action.primary]
```

What to do:

1. Move the hue a little, towards indigo or violet, until the check passes. `#3b43b8` (the Northstar test colour) passes.
2. If you cannot change the brand colour, ask the platform team. A change to the 10 degree rule is a decision for the design system owner, not something a tenant folder can set. The rule has not been relaxed for anyone.

A blue like `#2548b8` was used in the product requirements document as a demo colour. It is refused by this rule. That is a known difference between the document and what the platform does. It is listed as an open decision in `docs/tenant-test-readiness.md`.

## Contrast is checked in both modes

For your colour, in light and in dark mode, the platform checks the pairs that matter: text on your colour, your colour as text on the page background, and the focus ring. A light colour such as `#f2c94c` fails, because white text on it has a contrast of 1.59:1 and it needs at least 2.21:1:

```
error contrast-too-low: Primary text (outline, ghost, link variants) has a contrast of 1.59:1
in light mode. It needs at least 2.21:1. [feedback.primary.text]
In light mode, a colour such as #c49c00 keeps this pair above 2.21:1.
```

When a pair fails, the message names the pair and the mode, and suggests the nearest colour that passes. The suggestion is a starting point. Choose the final colour with your design lead. The `report` command (below) lists every pair, with the ratio, the needed ratio and pass or fail.

## Fonts

- Use a font from the approved list (28 families, plus the generic `system-ui`, `sans-serif`, `serif`, `monospace` and similar). The list is in `packages/theme-engine/src/assets/fonts.ts`. Using one from the list needs no file and no licence declaration.
- To use your own font, send `woff2` files. Other formats are refused (`font-not-woff2`).
  - At most 6 files, at most 4 different weights, at most 400 KB per file.
  - For each file, say in the manifest which family, weight (100 to 900 in steps of 100) and style it is, and the licence: `owned`, `open-licence` or `licensed-to-tenant`.
  - A file without a licence is refused (`font-licence-missing`).
  - A font whose own metadata says it may not be embedded is refused (`font-embedding-restricted`).
  - The family name in the manifest must match the family name inside the file (`font-metadata-mismatch`).
- The whole theme must stay small. The compiled CSS may be at most 12 KB when gzipped (`css-too-large`).

The platform has not had the licence terms reviewed by legal. Until it does, the licence you declare is the one the platform records, and you are responsible for it being true.

## Logo, favicon and icons

- Logo: `svg`, `png` or `webp`, at most 512 KB. Raster images may be at most 4096 px on a side.
- Favicon: `svg`, `png` or `ico`, at most 128 KB.
- SVG files are cleaned before use. Scripts, external links, embedded HTML and event handlers are removed or refused. If something was removed, the check says `svg-cleaned` and tells you what, so you can fix your source file. If the file cannot be made safe, it says `svg-forbidden`. An SVG may have at most 2000 elements and 32 levels of nesting.
- Icons: only the `lucide` collection, written as `i-lucide-<name>`, in the four slots listed above.

Keep the logo readable at small sizes. The platform does not check how it looks.

## Check your folder yourself

You can run the same checks the platform runs. In a folder that contains your package:

```
theme-engine validate ./my-theme
```

Once `@brewflocktechnologies-ui/theme-engine` is published, install it and the command is `theme-engine`. Until then, the platform team can give you the result of the check, or you can run it from a copy of this repository with `node packages/theme-engine/bin/theme-engine.js validate ./my-theme`.

A good result says `Valid. 0 warnings.` and exits with code 0. A problem prints each error with its code, a plain sentence and the path it is about, and exits with code 1. Exit code 2 means the command line itself was wrong.

To see what the platform will do with your files, run:

```
theme-engine report ./my-theme
```

It prints a short report you can read and share:

- **Result**: valid or not.
- **Errors** and **Warnings**.
- **Mapped**: which of your values were used, and for what.
- **Filled from the Nuxt UI default**: what you did not set, so the platform used its default.
- **Ignored**: values in your files that are not part of the theme contract.
- **Contrast**: every pair, in both modes, with the ratio, the ratio needed and pass or fail.

Both commands take `--json` (for `validate`) and `--stage a` or `--stage b`. Leave the stage alone. Use `a`.

## What happens after you send it

1. **Review the report.** The platform team runs the same checks and reads the report with you. An error must be fixed before anything else happens.
2. **Mapping review.** Your values are matched to the platform's own names. The engine does this on its own. A person confirms the result. For anything unusual, an assistant may suggest a mapping, and a person decides. See `docs/ai-operations.md` for what the assistant may and may not do.
3. **Approval.** A person approves the exact revision. A tenant can be marked high risk. For a high risk tenant the person who submitted the theme may not approve it, and the person who approved it may not publish it. Which tenants are marked high risk is not decided.
4. **Publish.** The approved revision is published. Your tenant's pages use it from the next request. A bad publish can be rolled back; see `docs/theme-operations.md`.

How long approval takes is **not decided**. The owner of the approval step is "to be named" (see `docs/governance.md`), and no time has been promised. Ask the platform team for a date when you send the folder.

## Asking for something else

If you need something that is not on the list above (a different shape of button, a second brand colour, a new icon set, a component that does not exist), do not send CSS. Ask the platform team to open a component proposal or, for a change to what a theme may contain, an RFC against the theme contract (`docs/rfc/theme-contract-v1.md`). The platform builds it once, for every tenant, and you then use it by setting a token.

CSS written for one tenant is refused on purpose. It would break for the other tenants, and the platform could not promise accessibility for it.
