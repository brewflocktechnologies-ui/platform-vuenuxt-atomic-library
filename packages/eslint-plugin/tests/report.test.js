import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { report } from '../src/report.js'

const fixtures = join(dirname(fileURLToPath(import.meta.url)), 'fixtures/app/src')

describe('adoption report', () => {
  const r = report(fixtures)

  it('counts kit components against raw Nuxt UI and native elements', () => {
    // Good.vue: 3 kit. Bad.vue: 1 kit, 1 raw Nuxt UI, 1 native button.
    expect(r.ui).toMatchObject({ kit: 4, raw: 1, native: 1, total: 6, share: 66.7 })
    expect(r.files).toBe(2)
  })

  it('counts the guardrail violations by rule', () => {
    expect(r.violations['ds/no-ui-prop']).toBe(1)
    expect(r.violations['ds/no-palette-classes']).toBe(1)
    expect(r.violations['ds/no-hardcoded-color']).toBe(1)
    expect(r.violations['ds/no-imitation-html']).toBe(1)
    expect(r.hardCodedColours).toBe(2)
  })

  it('lists ds-exception comments with their issue', () => {
    expect(r.exceptions).toEqual([{ file: 'Bad.vue', line: 6, issue: 12, reason: 'legacy chart' }])
  })
})
