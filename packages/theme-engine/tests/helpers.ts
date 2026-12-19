import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import Ajv2020 from 'ajv/dist/2020.js'

const here = dirname(fileURLToPath(import.meta.url))
export const fixturesDir = join(here, '..', 'fixtures')
export const schemasDir = join(here, '..', 'schemas')

export const readJson = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'))

export function compileSchema(file: string) {
  const ajv = new Ajv2020({ strict: true, allErrors: true })
  return ajv.compile(readJson(join(schemasDir, file)) as object)
}

export const goodTenants = ['northstar', 'trailhead', 'bloom', 'baseline']

export const brokenNames = (): string[] =>
  readdirSync(join(fixturesDir, 'broken'), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort()

export const expectedOf = (name: string) =>
  readJson(join(fixturesDir, 'broken', name, 'expected.json')) as { code: string; step: number }
