#!/usr/bin/env node
/**
 * The numbers for the monthly design system review (docs/metrics.md explains each one).
 * Usage: node scripts/metrics.mjs [--markdown]   (JSON by default)
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { spawnSync } from 'node:child_process'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'))
const LIFECYCLE = ['proposed', 'alpha', 'beta', 'stable', 'deprecated']

const meta = read('packages/ui-kit/src/components.meta.json')
const lifecycle = Object.fromEntries(
  LIFECYCLE.map((l) => [l, meta.filter((m) => m.lifecycle === l).length]),
)
const usable = meta.length - lifecycle.deprecated
const stableShare = usable ? Math.round((lifecycle.stable / usable) * 100) : 0

const { report } = await import(
  pathToFileURL(join(root, 'packages/eslint-plugin/src/report.js')).href
)
const adoption = report(join(root, 'apps/playground/src'))

const ex = spawnSync(process.execPath, [join(root, 'scripts/ds-exceptions.mjs')], {
  cwd: root,
  encoding: 'utf8',
})
const exceptions = ex.stdout ? JSON.parse(ex.stdout).count : 0

const waivers = Object.values(read('packages/tokens/src/a11y-waivers.json').waivers)

const metrics = {
  components: { total: meta.length, ...lifecycle, stableShare, stableTarget: 80 },
  adoption: {
    app: 'apps/playground',
    kitShare: adoption.ui.share,
    kit: adoption.ui.kit,
    raw: adoption.ui.raw,
    native: adoption.ui.native,
    violations: Object.values(adoption.violations).reduce((a, b) => a + b, 0),
    target: 95,
  },
  exceptions: { count: exceptions, max: 10 },
  contrastWaivers: {
    total: waivers.length,
    unapproved: waivers.filter((w) => !w.approvedBy).length,
  },
}

if (process.argv.includes('--markdown')) {
  const m = metrics
  console.log(`# Design system review

## Components

- ${m.components.total} components: ${LIFECYCLE.map((l) => `${m.components[l]} ${l}`).join(', ')}
- Stable: ${m.components.stableShare}% (target ${m.components.stableTarget}%)

## Adoption (${m.adoption.app})

- UI built from kit components: ${m.adoption.kitShare}% (target ${m.adoption.target}%): ${m.adoption.kit} kit, ${m.adoption.raw} raw Nuxt UI, ${m.adoption.native} native elements
- Guardrail violations: ${m.adoption.violations}
- Exceptions: ${m.exceptions.count} of ${m.exceptions.max} allowed

## Accessibility

- Contrast waivers: ${m.contrastWaivers.total}, of which ${m.contrastWaivers.unapproved} are not yet approved by the owner

## To do at the review

See docs/monthly-review.md for the agenda.`)
} else console.log(JSON.stringify(metrics, null, 2))
