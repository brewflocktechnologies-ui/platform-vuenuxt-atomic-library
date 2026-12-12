import { Linter } from 'eslint'
import vueParser from 'vue-eslint-parser'
import tsParser from '@typescript-eslint/parser'
import plugin from '../src/index.js'

const linter = new Linter({ configType: 'flat' })

/** Lints `code` as `filename` with the given ds rules and returns the messages. */
export function lint(code, filename, rules) {
  return linter.verify(
    code,
    [
      {
        files: ['**/*.{vue,ts,js}'],
        plugins: { ds: plugin },
        linterOptions: { reportUnusedDisableDirectives: 'off' },
        languageOptions: {
          parser: vueParser,
          parserOptions: { parser: tsParser, ecmaVersion: 'latest', sourceType: 'module' },
        },
        rules,
      },
    ],
    { filename },
  )
}

export const ids = (messages) => messages.map((m) => m.ruleId)
