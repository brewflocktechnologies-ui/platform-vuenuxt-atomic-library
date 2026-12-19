import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildBom, purl } from './sbom.mjs'

const project = {
  name: '@scope/pkg',
  version: '1.2.3',
  dependencies: {
    a: {
      version: '1.0.0',
      dependencies: { '@x/b': { version: '2.0.0' } },
    },
    '@x/b': { version: '2.0.0' },
    sibling: { version: 'link:../sibling' },
  },
}
const licences = new Map([
  ['a@1.0.0', 'MIT'],
  ['@x/b@2.0.0', '(MIT OR CC0-1.0)'],
])
const bom = buildBom(project, licences, { now: new Date('2026-01-01T00:00:00Z'), serial: 'abc' })

test('names the package and says what format it is', () => {
  assert.equal(bom.bomFormat, 'CycloneDX')
  assert.equal(bom.specVersion, '1.5')
  assert.equal(bom.serialNumber, 'urn:uuid:abc')
  assert.equal(bom.metadata.component.purl, 'pkg:npm/%40scope/pkg@1.2.3')
})

test('lists each dependency once, with a purl and its licence', () => {
  assert.deepEqual(
    bom.components.map((c) => c.purl),
    ['pkg:npm/%40x/b@2.0.0', 'pkg:npm/a@1.0.0'],
  )
  assert.deepEqual(bom.components[1].licenses, [{ license: { id: 'MIT' } }])
  assert.deepEqual(bom.components[0].licenses, [{ expression: '(MIT OR CC0-1.0)' }])
  assert.equal(bom.components[0].group, '@x')
})

test('records who depends on whom, and leaves out workspace links', () => {
  const edge = (ref) => bom.dependencies.find((d) => d.ref === ref).dependsOn
  assert.deepEqual(edge(purl('@scope/pkg', '1.2.3')), ['pkg:npm/%40x/b@2.0.0', 'pkg:npm/a@1.0.0'])
  assert.deepEqual(edge('pkg:npm/a@1.0.0'), ['pkg:npm/%40x/b@2.0.0'])
  assert.ok(!JSON.stringify(bom).includes('sibling'))
})
