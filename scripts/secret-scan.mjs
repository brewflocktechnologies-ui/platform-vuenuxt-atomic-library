#!/usr/bin/env node
/**
 * Pre-push secret scan: gitleaks over the commits that are about to be pushed. Needs the `gitleaks` program on
 * the PATH. Without it the hook says so and lets the push go: the same scan runs in CI (security.yml) and blocks
 * there. Install it from https://github.com/gitleaks/gitleaks/releases.
 */
import { spawnSync } from 'node:child_process'

const has = spawnSync('gitleaks', ['version'], {
  encoding: 'utf8',
  shell: process.platform === 'win32',
})
if (has.status !== 0) {
  console.log(
    'secret-scan: gitleaks is not installed, so no local scan. CI scans every push to a pull request.',
  )
  process.exit(0)
}
const base = spawnSync('git', ['rev-parse', '--verify', '--quiet', 'origin/main'], {
  encoding: 'utf8',
})
const range = base.status === 0 ? 'origin/main..HEAD' : '-n 20'
const run = spawnSync('gitleaks', ['git', '--no-banner', '--redact', `--log-opts=${range}`], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
})
if (run.status !== 0) {
  console.error(
    'secret-scan: gitleaks found something that looks like a secret. Remove it from the commits before pushing.',
  )
  process.exit(1)
}
