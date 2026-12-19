import assert from 'node:assert/strict'
import { test } from 'node:test'
import { classify } from './audit-check.mjs'

const report = {
  advisories: {
    1: {
      github_advisory_id: 'GHSA-aaaa',
      module_name: 'tar',
      severity: 'high',
      title: 'x',
      findings: [{ paths: ['apps__nuxt-fixture>nitropack>tar'] }],
    },
    2: {
      github_advisory_id: 'GHSA-bbbb',
      module_name: 'left-pad',
      severity: 'critical',
      title: 'y',
      findings: [{ paths: ['packages__nuxt-theme>left-pad'] }],
    },
    3: {
      github_advisory_id: 'GHSA-cccc',
      module_name: 'minimatch',
      severity: 'moderate',
      title: 'z',
      findings: [{ paths: ['packages__ui-kit>minimatch'] }],
    },
  },
}
const published = new Set(['packages__nuxt-theme', 'packages__ui-kit'])

test('only a high or critical advisory that reaches a published package fails', () => {
  const { rows, failures } = classify(report, published)
  assert.equal(rows.length, 3)
  assert.deepEqual(
    failures.map((f) => f.id),
    ['GHSA-bbbb'],
  )
})

test('one reachable only from a private app is listed but not shipped', () => {
  const { rows } = classify(report, published)
  assert.equal(rows.find((r) => r.id === 'GHSA-aaaa').shipped, false)
})

test('an accepted exception passes until its date', () => {
  const ex = [{ advisory: 'GHSA-bbbb', until: '2026-12-31', reason: 'r' }]
  assert.equal(classify(report, published, ex, new Date('2026-06-01')).failures.length, 0)
  assert.equal(classify(report, published, ex, new Date('2027-01-02')).failures.length, 1)
})
