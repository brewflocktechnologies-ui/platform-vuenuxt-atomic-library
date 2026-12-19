---
'@brewflocktechnologies-ui/nuxt-theme': minor
'@brewflocktechnologies-ui/theme-engine': minor
'@brewflocktechnologies-ui/ui-kit': minor
---

Add the Nuxt module. It picks the tenant from the app's own hook on every request, checks the theme before using it, writes the tenant's colours, density and mode into the server HTML so there is no flash, and falls back to the last known good theme and then the baseline. Themes are served from content-hashed addresses, and a strict Content-Security-Policy with a nonce for each response is supported. The engine exports `verifyArtifact` and `verifyAssetBytes`. `PlatformUI` keeps a theme state that a host already provided, and the theme state can hand the colour mode to the host (`modeBinding`).

The engine also fixes a rare case where a brand colour on the edge of sRGB (such as `#0c00ea`) gave a shade that rounded to just outside it.
