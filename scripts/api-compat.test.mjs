import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isAdditive } from './api-compat.mjs'

const additive = {
  'a name added to a union': ['type "PAlert" | "PCard"', 'type "PAlert" | "PBadge" | "PCard"'],
  'a name added to the name list': [
    'readonly ["PAlert", "PCard"]',
    'readonly ["PAlert", "PBadge", "PCard"]',
  ],
  'a message added to the table': ['{ readonly a: "A"; }', '{ readonly a: "A"; readonly b: "B"; }'],
  'a key added to a function parameter': [
    '() => { t: (key: "a" | "b") => string; }',
    '() => { t: (key: "a" | "b" | "c") => string; }',
  ],
  'an optional parameter added': ['(a: string) => void', '(a: string, b?: number) => void'],
}

const breaking = {
  'a name removed from a union': ['type "PAlert" | "PCard"', 'type "PAlert"'],
  'a name renamed in the list': ['readonly ["PAlert", "PCard"]', 'readonly ["PAlert", "PTile"]'],
  'a message changed': ['{ readonly a: "A"; }', '{ readonly a: "B"; }'],
  'a message removed': ['{ readonly a: "A"; readonly b: "B"; }', '{ readonly a: "A"; }'],
  'a return type widened': ['() => string', '() => string | number'],
  'a required parameter added': ['(a: string) => void', '(a: string, b: number) => void'],
  'a required property added': ['{ a: string; }', '{ a: string; b: string; }'],
  'an optional property made required': ['{ a?: string; }', '{ a: string; }'],
  'a component swapped': ['typeof UButton', 'typeof UBadge'],
}

for (const [name, [before, after]] of Object.entries(additive))
  test(`additive: ${name}`, () => assert.equal(isAdditive(before, after), true))

for (const [name, [before, after]] of Object.entries(breaking))
  test(`breaking: ${name}`, () => assert.equal(isAdditive(before, after), false))
