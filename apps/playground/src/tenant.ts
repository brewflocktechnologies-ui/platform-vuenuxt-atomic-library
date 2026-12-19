// `?tenant=indigo` names a Tailwind palette. It is compiled by the theme engine like any tenant package, so the
// playground shows what an app gets from `<PThemeProvider>`, and the colour has passed the same checks.
import {
  compile,
  presetPackage,
  presetNames,
  type ThemeArtifact,
} from '@brewflocktechnologies-ui/theme-engine'

function fromQuery(): ThemeArtifact | null {
  if (typeof location === 'undefined') return null
  const name = new URLSearchParams(location.search).get('tenant')
  if (!name || !presetNames().includes(name)) return null
  const result = compile(presetPackage(name), { preset: name })
  return result.ok ? result.artifact : null
}

export const tenantArtifact = fromQuery()
