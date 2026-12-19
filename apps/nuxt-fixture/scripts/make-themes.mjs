// Compiles the engine's three demo tenants into the folder the fixture reads its themes from.
//
//   themes-data/<tenant>/pointer.json                  { "revision": "<current>" }
//   themes-data/<tenant>/last-known-good.json          { "revision": "<previous>" }
//   themes-data/<tenant>/revisions/<revision>.json     the artefact
//   themes-data/<tenant>/files/<revision>/<stored>     its stored files
//
// The previous revision is the same package with the other density, so the two differ and the fallback is visible.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile } from '@brewflocktechnologies-ui/theme-engine'
import { nodeFontReader, readPackageDir } from '@brewflocktechnologies-ui/theme-engine/node'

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

for (const tenant of ['northstar', 'trailhead', 'bloom', 'fontco']) {
  const current = build(tenant)
  const other = current.artifact.density === 'compact' ? 'comfortable' : 'compact'
  const previous = build(tenant, other)
  const dir = join(out, tenant)
  mkdirSync(join(dir, 'revisions'), { recursive: true })
  for (const r of [current, previous]) {
    writeFileSync(join(dir, 'revisions', `${r.artifact.revision}.json`), JSON.stringify(r.artifact))
    for (const [name, bytes] of Object.entries(r.outputs)) {
      const file = join(dir, 'files', r.artifact.revision, name.replace(/^assets\//, ''))
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, bytes)
    }
  }
  writeFileSync(join(dir, 'pointer.json'), JSON.stringify({ revision: current.artifact.revision }))
  writeFileSync(
    join(dir, 'last-known-good.json'),
    JSON.stringify({ revision: previous.artifact.revision }),
  )
  console.log(
    `${tenant}: current ${current.artifact.revision}, previous ${previous.artifact.revision}`,
  )
}
