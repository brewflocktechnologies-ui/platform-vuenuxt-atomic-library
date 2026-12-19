# @brewflocktechnologies-ui/ui-tokens

## 0.2.0

### Minor Changes

- [#5](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/pull/5) [`211cfa4`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/211cfa4cd71f0f4c61e87d811ed81bdd74d9fa36) Thanks [@brewflocktechnologies-ui](https://github.com/brewflocktechnologies-ui)! - The hue guard no longer covers the info colour, so blue brand colours (for example #2548b8 and the Tailwind `blue` palette) are allowed. A primary is still refused within 10 degrees of success, warning or error.

- [#5](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/pull/5) [`bcd09f9`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/bcd09f9023b00db8804c1f87e8c5f7b5b778d9be) Thanks [@brewflocktechnologies-ui](https://github.com/brewflocktechnologies-ui)! - Add the theme engine: parse, normalize, derive a colour scale from a brand colour, validate, compile to an artefact and to CSS, and the `theme-engine` command line. The tokens package exports its contrast rules (`/contrast`) and DTCG helpers (`/dtcg`) so the engine judges tenant colours like the kit's own.

### Patch Changes

- [#5](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/pull/5) [`43e3160`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/43e316097274f94db1a488bc68bede91408da7fb) Thanks [@brewflocktechnologies-ui](https://github.com/brewflocktechnologies-ui)! - A loading `PButton` (and any other Nuxt UI loading icon) stops spinning under `prefers-reduced-motion: reduce`. `tokens.css` sets Tailwind's `--animate-spin` to `none` in that case.

## 0.1.0

### Minor Changes

- [`a02a9ba`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/a02a9ba226823f85d5a17388c5498ef7bd8258a4) Thanks [@madhusudancp](https://github.com/madhusudancp)! - Release 1 candidate. Tokens: DTCG sources with CSS, Tailwind, Nuxt UI, TypeScript, Figma and docs outputs, tenant theme validation. Kit: 16 atoms, 16 molecules, 10 organisms and 5 templates that look exactly like Nuxt UI, theme composables, the announcer, the shortcut registry and the view-model types.
