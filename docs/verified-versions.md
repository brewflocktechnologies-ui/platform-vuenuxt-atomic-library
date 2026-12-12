# Verified versions

Latest versions found on the npm registry on 2026-12-12. "Chosen" is what the repo uses. Spike results from Steps 02 and 03 are added to the notes.

| Package            | Latest found  | Chosen            | Notes                                                                            |
| ------------------ | ------------- | ----------------- | -------------------------------------------------------------------------------- |
| Node               | 22.20 (local) | 22 LTS (`.nvmrc`) |                                                                                  |
| pnpm               | 10.19 (local) | 10.19.0           |                                                                                  |
| `@nuxt/ui`         | 4.13.2        | `^4.13` (peer)    | Matches the plan's range. Plain-Vue usage verified in Step 03                    |
| `tailwindcss`      | 4.3.5         | `^4`              |                                                                                  |
| `vue`              | 3.5.47        | `^3.5`            |                                                                                  |
| `vite`             | 8.4.2         | `^7`              | Held at 7 until the Nuxt UI plugin is verified on 8                              |
| `storybook`        | 11.0.5        | `^10` (planned)   | The plan says Storybook 10. Version 11 is out. Decide in Step 04 and record here |
| `style-dictionary` | 5.8.0         | planned           | Step 02 spike                                                                    |
| `vitest`           | 5.1.2         | planned           | Step 04                                                                          |
| `@playwright/test` | 1.66.0        | planned           | Step 04                                                                          |
| `@changesets/cli`  | 3.2.0         | `^3.2`            |                                                                                  |

## Step 02 findings (tokens)

- **Build tool:** a small custom TypeScript build (`packages/tokens/build`, `culori` for colour maths), not Style Dictionary or Terrazzo. It reads DTCG 2025.10 directly (colour objects, `{value, unit}` dimensions and durations, shadow and typography composites) and keeps the light/dark split, the tier rules and the 6 outputs in one place. The authored format stays plain DTCG, so Style Dictionary can be swapped in later.
- **Nuxt UI variables verified in `@nuxt/ui@4.13.2`:** `--ui-text*`, `--ui-bg*`, `--ui-border*`, `--ui-radius: 0.25rem` (in `dist/runtime/index.css`); `--ui-color-<color>-<shade>` for all 7 colours; `--ui-<color>` for the 6 non-neutral colours at shade 500 (light) and 400 (dark); there is no `--ui-neutral`. Default colours: primary green, secondary blue, success green, info blue, warning yellow, error red, neutral slate.
- **Nuxt UI radius scale:** `--radius-xs..3xl` are multiples of `--ui-radius` (0.5, 1, 1.5, 2, 3, 4, 6). The semantic radius tokens emit those `calc()` expressions.
- **Tailwind 4.3.5** ships 26 palettes (it now includes taupe, mauve, mist and olive).
- **Parity test:** `packages/tokens/tests/nuxt-ui-parity.test.ts` reads Nuxt UI's real `index.css` and fails if a mirrored token resolves to a different colour in light or dark.
