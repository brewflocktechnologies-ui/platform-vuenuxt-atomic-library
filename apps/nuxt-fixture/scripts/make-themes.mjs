// Compiles the engine's demo tenants into the folder the fixture reads its themes from, using the engine's own
// reference store (`FileThemeStore`), so the fixture reads what a real publish writes:
//
//   themes-data/<tenant>/pointer.json                  { "revision": "<current>", "previous": ["<previous>"] }
//   themes-data/<tenant>/last-known-good.json          { "revision": "<previous>" }
//   themes-data/<tenant>/revisions/<revision>.json     the artefact
//   themes-data/<tenant>/files/<revision>/<stored>     its stored files
//
// The previous revision is the same package with the other density, so the two differ and the fallback is visible.
import { rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile } from '@brewflocktechnologies-ui/theme-engine'
import {
  FileThemeStore,
  nodeFontReader,
  readPackageDir,
} from '@brewflocktechnologies-ui/theme-engine/node'

const here = dirname(fileURLToPath(import.meta.url))
const out = resolve(here, '..', 'themes-data')
const fixtures = resolve(here, '..', '..', '..', 'packages', 'theme-engine', 'fixtures')
const own = resolve(here, '..', 'tenants')
const packageDir = (tenant) => (tenant === 'fontco' ? join(own, tenant) : join(fixtures, tenant))

rmSync(out, { recursive: true, force: true })

function build(tenant, density) {
  const files = readPackageDir(packageDir(tenant))
  if (density) {
    const manifest = JSON.parse(files['manifest.json'])
    manifest.density = density
    files['manifest.json'] = JSON.stringify(manifest)
  }
  const result = compile(files, { fontReader: nodeFontReader })
  if (!result.ok)
    throw new Error(`${tenant} does not compile: ${result.errors.map((e) => e.code).join(', ')}`)
  return result
}

const store = new FileThemeStore(out)

for (const tenant of ['northstar', 'trailhead', 'bloom', 'fontco']) {
  const current = build(tenant)
  const other = current.artifact.density === 'compact' ? 'comfortable' : 'compact'
  const previous = build(tenant, other)
  const files = (r) =>
    Object.entries(r.outputs).map(([name, bytes]) => ({
      name: name.replace(/^assets\//, ''),
      bytes,
    }))
  await store.putArtifact(tenant, previous.artifact, files(previous))
  await store.putArtifact(tenant, current.artifact, files(current))
  // The previous revision first, then the current one: the history is what a publish leaves.
  await store.setPointer(tenant, previous.artifact.revision, null)
  await store.setPointer(tenant, current.artifact.revision, previous.artifact.revision)
  console.log(
    `${tenant}: current ${current.artifact.revision}, previous ${previous.artifact.revision}`,
  )
}
