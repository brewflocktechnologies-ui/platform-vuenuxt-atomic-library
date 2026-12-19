---
'@brewflocktechnologies-ui/ui-tokens': patch
---

A loading `PButton` (and any other Nuxt UI loading icon) stops spinning under `prefers-reduced-motion: reduce`. `tokens.css` sets Tailwind's `--animate-spin` to `none` in that case.
