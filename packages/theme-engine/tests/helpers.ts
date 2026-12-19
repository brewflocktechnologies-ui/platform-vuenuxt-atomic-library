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

import { readPackageDir } from '../src/node'
import type { PackageFiles } from '../src/types'

export const loadFixture = (name: string, broken = false): PackageFiles =>
  readPackageDir(join(fixturesDir, broken ? 'broken' : '', name))

/** A small package built in memory: a manifest and one token file. */
export function pack(
  tokens: unknown,
  manifest: Record<string, unknown> = {},
  extra: PackageFiles = {},
): PackageFiles {
  return {
    'manifest.json': JSON.stringify({
      schema: 'theme-package/1',
      tenantId: 'test-tenant',
      name: 'Test tenant',
      dtcg: '2025.10',
      tokens: { base: 'tokens/base.tokens.json' },
      ...manifest,
    }),
    'tokens/base.tokens.json': JSON.stringify(tokens),
    ...extra,
  }
}

export const srgb = (hex: string) => ({
  colorSpace: 'srgb',
  components: [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255),
  alpha: 1,
  hex,
})

export const primary = (value: unknown) => ({
  color: { $type: 'color', action: { primary: { $value: value } } },
})
