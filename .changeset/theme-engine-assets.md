---
'@brewflocktechnologies-ui/theme-engine': minor
---

Add the asset checks: zip archive intake with limits (zip bombs are refused before expanding), an SVG allow-list sanitiser, PNG and WebP type checks with metadata removed, woff2 font checks with a metric-matched fallback `@font-face`, icon slot checks, and content-hashed output names. `validate` and `compile` run them, and the artefact lists the stored files.
