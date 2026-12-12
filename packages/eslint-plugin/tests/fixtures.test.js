import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { Linter } from 'eslint'
import plugin from '../src/index.js'

const dir = join(dirname(fileURLToPath(import.meta.url)), 'fixtures')
const linter = new Linter({ configType: 'flat' })

/** Lints each fixture with the real `kit` config. Each file declares the rule ids it must trigger. */
function lintFixture(path) {
  const code = readFileSync(path, 'utf8')
  const expectLine = /expect:([^\n]*?)(?:-->|\n)/.exec(code)?.[1] ?? ''
  const expected = expectLine
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  const filename = /file:\s*(\S+)/.exec(code)?.[1] ?? 'src/atoms/X/X.vue'
  const messages = linter.verify(code, plugin.configs.kit, { filename })
  return {
    expected,
    actual: messages
      .filter((m) => m.ruleId?.startsWith('ds/'))
      .map((m) => m.ruleId)
      .sort(),
    messages,
  }
}

describe('guardrails fail on bad files (so they cannot rot silently)', () => {
  for (const name of readdirSync(join(dir, 'bad'))) {
    it(name, () => {
      const { expected, actual } = lintFixture(join(dir, 'bad', name))
      expect(expected.length).toBeGreaterThan(0)
      expect(actual).toEqual([...expected].sort())
    })
  }
})

describe('guardrails accept clean files', () => {
  for (const name of readdirSync(join(dir, 'good'))) {
    it(name, () => {
      const { actual, messages } = lintFixture(join(dir, 'good', name))
      expect(actual, JSON.stringify(messages)).toEqual([])
    })
  }
})
