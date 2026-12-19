import assert from 'node:assert/strict'
import { test } from 'node:test'
import { evaluate } from './osv-check.mjs'

const pkg = (name, groups, vulns) => ({
  package: { name, version: '1.0.0' },
  groups,
  vulnerabilities: vulns,
})
const vuln = (id, fixed) => ({
  id,
  affected: [
    { ranges: [{ events: [{ introduced: '0' }, ...(fixed ? [{ fixed: '2.0.0' }] : [])] }] },
  ],
})
const report = {
  results: [
    {
      packages: [
        pkg('tar', [{ ids: ['A'], max_severity: '7.2' }], [vuln('A', true)]),
        pkg('foo', [{ ids: ['B'], max_severity: '9.8' }], [vuln('B', false)]),
        pkg('bar', [{ ids: ['C'], max_severity: '6.5' }], [vuln('C', true)]),
        pkg('baz', [{ ids: ['D'], max_severity: '9.1' }], [vuln('D', true)]),
      ],
    },
  ],
}

test('blocks a score of 7 or more that has a fix, and lists the others', () => {
  const { rows, failures } = evaluate(report)
  assert.equal(rows.length, 4)
  assert.deepEqual(failures.map((f) => f.package).sort(), ['baz', 'tar'])
})

test('an exception holds until its date', () => {
  const ex = [{ package: 'tar', until: '2027-03-31', reason: 'r' }]
  assert.deepEqual(
    evaluate(report, ex, new Date('2026-12-01')).failures.map((f) => f.package),
    ['baz'],
  )
  assert.equal(evaluate(report, ex, new Date('2027-04-02')).failures.length, 2)
})

test('an empty report passes', () => {
  assert.deepEqual(evaluate({ results: [] }).failures, [])
})
