import assert from 'node:assert/strict'
import { test } from 'node:test'
import { check, expressionAllowed } from './licence-check.mjs'

const allowed = ['MIT', 'ISC', 'Apache-2.0', 'BSD-3-Clause']

test('a plain allowed licence passes and an unknown one does not', () => {
  assert.equal(expressionAllowed('MIT', allowed), true)
  assert.equal(expressionAllowed('GPL-3.0', allowed), false)
  assert.equal(expressionAllowed('Unknown', allowed), false)
  assert.equal(expressionAllowed('SEE LICENSE IN LICENSE.txt', allowed), false)
})

test('OR needs one allowed side, AND needs both', () => {
  assert.equal(expressionAllowed('(BSD-3-Clause OR GPL-2.0)', allowed), true)
  assert.equal(expressionAllowed('GPL-2.0 OR GPL-3.0', allowed), false)
  assert.equal(expressionAllowed('MIT AND ISC', allowed), true)
  assert.equal(expressionAllowed('MIT AND GPL-3.0', allowed), false)
})

test('brackets group, and AND binds tighter than OR', () => {
  assert.equal(expressionAllowed('GPL-3.0 OR (MIT AND ISC)', allowed), true)
  assert.equal(expressionAllowed('GPL-3.0 AND MIT OR ISC', allowed), true)
  assert.equal(expressionAllowed('(GPL-3.0 OR MIT) AND GPL-2.0', allowed), false)
})

test('an unbalanced expression does not pass by accident', () => {
  assert.equal(expressionAllowed('MIT)', allowed), false)
  assert.equal(expressionAllowed('', allowed), false)
})

test('check() reports a disallowed package, and accepts a listed exception', () => {
  const licences = {
    MIT: [{ name: 'a', versions: ['1.0.0'] }],
    'GPL-3.0': [{ name: 'b', versions: ['2.0.0'] }],
  }
  const bad = check(licences, { allowed, exceptions: [] })
  assert.deepEqual(bad.problems, ['b@2.0.0 uses "GPL-3.0", which is not allowed'])
  const ok = check(licences, {
    allowed,
    exceptions: [{ name: 'b', licence: 'GPL-3.0', reason: 'x', reviewedBy: 'y' }],
  })
  assert.deepEqual(ok.problems, [])
})
