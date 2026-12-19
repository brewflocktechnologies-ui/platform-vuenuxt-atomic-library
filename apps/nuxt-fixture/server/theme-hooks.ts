import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { getRequestHost } from 'h3'
import { defineThemeHooks, type ThemeSource } from '@brewflocktechnologies-ui/nuxt-theme/hooks'

/**
 * The fixture's fake tenant directory. The tenant comes from the host name, through this table, and from nothing
 * else: the harness sends a spoofed `?tenant=` and `x-tenant` header and checks they change nothing.
 */
const directory: Record<string, string | null> = {
  'northstar.localhost': 'northstar',
  'trailhead.localhost': 'trailhead',
  'bloom.localhost': 'bloom',
  'fontco.localhost': 'fontco',
  // Only the security test uses this one: its themes folder holds a tenant with markup in its name.
  'evil.localhost': 'evil',
  'unknown.localhost': null,
}

const root = () => resolve(process.env.THEMES_DIR ?? join(process.cwd(), 'themes-data'))
const readJson = async (file: string) => JSON.parse(await readFile(file, 'utf8')) as unknown

/**
 * Themes in files. There is no cache, so a test can change a file while the server runs. A real store would cache
 * artefacts by revision for ever, because a revision never changes.
 */
const source: ThemeSource = {
  getPointer: async (tenantId) =>
    (await readJson(join(root(), tenantId, 'pointer.json'))) as { revision: string },
  getLastKnownGood: async (tenantId) =>
    (await readJson(join(root(), tenantId, 'last-known-good.json'))) as { revision: string },
  getArtifact: async (tenantId, revision) =>
    readJson(join(root(), tenantId, 'revisions', `${revision}.json`)),
  getAsset: async (tenantId, revision, path) =>
    new Uint8Array(await readFile(join(root(), tenantId, 'files', revision, path))),
}

export default defineThemeHooks({
  resolveTenant: (event) => {
    const host =
      getRequestHost(event as Parameters<typeof getRequestHost>[0])
        .split(':')[0]
        ?.toLowerCase() ?? ''
    return directory[host] ?? null
  },
  themeSource: source,
  // The events are logged as JSON lines, as a log shipper would take them. The harness reads them back.
  onThemeEvent: (event) => console.log(JSON.stringify({ themeEvent: event })),
})
