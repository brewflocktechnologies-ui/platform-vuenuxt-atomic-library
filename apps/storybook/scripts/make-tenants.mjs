// Compiles the engine's demo tenants into `src/generated/tenants.json`, which the Storybook toolbar reads.
// The tenants are real: each package goes through the same validate and compile as a tenant's own would, and the
// stylesheet is the one an app would serve in document mode. `baseline` has no entry: it applies nothing.
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile, compileToCss } from '@brewflocktechnologies-ui/theme-engine'
import { nodeFontReader, readPackageDir } from '@brewflocktechnologies-ui/theme-engine/node'

const here = dirname(fileURLToPath(import.meta.url))
const fixtures = resolve(here, '..', '..', '..', 'packages', 'theme-engine', 'fixtures')
const out = resolve(here, '..', 'src', 'generated')

const tenants = {}
for (const id of ['northstar', 'trailhead', 'bloom']) {
  const result = compile(readPackageDir(join(fixtures, id)), { fontReader: nodeFontReader })
  if (!result.ok)
    throw new Error(`${id} does not compile: ${result.errors.map((e) => e.code).join(', ')}`)
  const { artifact } = result
  tenants[id] = {
    name: artifact.name,
    revision: artifact.revision,
    density: artifact.density,
    css: compileToCss(artifact),
    summary: {
      mapped: artifact.report.mapped.length,
      defaulted: artifact.report.defaulted.length,
      warnings: result.warnings.length + artifact.report.warnings.length,
    },
  }
}

mkdirSync(out, { recursive: true })
writeFileSync(join(out, 'tenants.json'), JSON.stringify({ tenants }, null, 2) + '\n')
console.log(
  `Compiled ${Object.keys(tenants).length} tenants: ${Object.entries(tenants)
    .map(([k, v]) => `${k} ${v.revision}`)
    .join(', ')}`,
)
