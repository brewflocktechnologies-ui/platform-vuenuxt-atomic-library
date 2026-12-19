import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile } from '@brewflocktechnologies-ui/theme-engine'
import type { ThemeArtifact } from '@brewflocktechnologies-ui/theme-engine'
import { nodeFontReader, readPackageDir } from '@brewflocktechnologies-ui/theme-engine/node'
import type { ThemeHooks, ThemeSource } from '../src/types'

const fixtures = join(
  fileURLToPath(new URL('.', import.meta.url)),
  '..',
  '..',
  'theme-engine',
  'fixtures',
)

/** A real, compiled artefact (with its stored files) from the engine's demo tenants. */
export function build(tenant: 'northstar' | 'trailhead' | 'bloom', density?: 'compact') {
  const files = readPackageDir(join(fixtures, tenant))
  if (density) {
    const manifest = JSON.parse(files['manifest.json'] as string)
    manifest.density = density
    files['manifest.json'] = JSON.stringify(manifest)
  }
  const result = compile(files, { fontReader: nodeFontReader })
  if (!result.ok) throw new Error(`${tenant} does not compile`)
  return result.artifact as ThemeArtifact
}

/** An in-memory source over a few artefacts, with switches to break it. */
export function memorySource(
  artifacts: Record<string, Record<string, unknown>>,
  pointers: Record<string, string>,
  lkg: Record<string, string> = {},
): ThemeSource & { calls: string[] } {
  const calls: string[] = []
  return {
    calls,
    getPointer: async (t) => {
      calls.push(`pointer:${t}`)
      return pointers[t] ? { revision: pointers[t] } : null
    },
    getLastKnownGood: async (t) => (lkg[t] ? { revision: lkg[t] } : null),
    getArtifact: async (t, r) => artifacts[t]?.[r] ?? null,
  }
}

export const hooksFor = (
  tenant: string | null | (() => string | null | Promise<string | null>),
  themeSource: ThemeSource,
  onDegraded?: ThemeHooks['onDegraded'],
): ThemeHooks => ({
  resolveTenant: typeof tenant === 'function' ? tenant : () => tenant,
  themeSource,
  ...(onDegraded && { onDegraded }),
})
