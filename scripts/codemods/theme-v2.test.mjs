import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { filesIn, migrateSource, run } from './theme-v2.mjs'

const here = fileURLToPath(new URL('.', import.meta.url))
const KIT = "'@brewflocktechnologies-ui/ui-kit'"

test('rewrites a read of only the primary colour, and the import with it', () => {
  const src = `import { PButton, useTenantTheme } from ${KIT}\nconst { primary } = useTenantTheme()\n`
  const { text, findings } = migrateSource(src, 'a.ts')
  assert.equal(text, `import { PButton, useTheme } from ${KIT}\nconst { primary } = useTheme()\n`)
  assert.deepEqual(
    findings.map((f) => f.action),
    ['rewritten'],
  )
})

test('keeps one useTheme in the import when it was there already', () => {
  const src = `import { useTenantTheme, useTheme } from ${KIT}\nconst { primary } = useTenantTheme()\n`
  assert.equal(
    migrateSource(src).text,
    `import { useTheme } from ${KIT}\nconst { primary } = useTheme()\n`,
  )
})

test('comments every other call, with what to do instead, at the same indent', () => {
  const src = `import { applyTenantTheme } from ${KIT}\nfunction f() {\n  applyTenantTheme({ primary: 'indigo' })\n}\n`
  const { text, findings } = migrateSource(src, 'a.ts')
  const lines = text.split('\n')
  assert.match(
    lines[2],
    /^ {2}\/\/ TODO\(theme-v2\): applyTenantTheme\(\) is deprecated\. Instead, compile the preset/,
  )
  assert.equal(lines[3], "  applyTenantTheme({ primary: 'indigo' })")
  assert.equal(lines[0], `import { applyTenantTheme } from ${KIT}`) // an import is not a call
  assert.deepEqual(
    findings.map((f) => [f.line, f.name, f.action]),
    [[3, 'applyTenantTheme', 'commented']],
  )
})

test('leaves a read of more than the primary colour for a person', () => {
  const src = `const { primary, apply } = useTenantTheme()\n`
  const { text, findings } = migrateSource(src)
  assert.match(text, /TODO\(theme-v2\): useTenantTheme\(\)/)
  assert.equal(findings[0].action, 'commented')
})

test('does nothing the second time', () => {
  const src = `import { applyTenantTheme, clearTenantTheme } from ${KIT}\napplyTenantTheme({ primary: 'teal' })\nclearTenantTheme()\n`
  const once = migrateSource(src).text
  const twice = migrateSource(once)
  assert.equal(twice.text, once)
  assert.deepEqual(new Set(twice.findings.map((f) => f.action)), new Set(['already commented']))
})

test('ignores commented lines, other packages and similar names', () => {
  const src = `// applyTenantTheme() was here\nimport { applyTenantTheme } from './mine'\nconst applyTenantThemeX = 1\n`
  assert.deepEqual(
    migrateSource(src).findings.map((f) => f.name),
    [],
  )
})

test('works on a copy of the consumer app: reports by default, changes the copy with --write', () => {
  const dir = mkdtempSync(join(tmpdir(), 'theme-v2-'))
  try {
    cpSync(join(here, '..', 'consumer-app', 'src'), dir, { recursive: true })
    const before = readFileSync(join(dir, 'main.ts'), 'utf8')
    assert.ok(before.includes('applyTenantTheme('))

    const dry = run(dir)
    assert.ok(dry.some((f) => f.name === 'applyTenantTheme'))
    assert.equal(readFileSync(join(dir, 'main.ts'), 'utf8'), before)

    run(dir, { write: true })
    const after = readFileSync(join(dir, 'main.ts'), 'utf8')
    assert.match(after, /TODO\(theme-v2\): applyTenantTheme\(\)/)
    assert.ok(after.includes('applyTenantTheme({ primary: tenant })'))

    // The app is as it was apart from the added line, so it still builds and behaves the same.
    assert.equal(after.replace(/^.*TODO\(theme-v2\).*\n/m, ''), before)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('the command line reports, writes and checks', () => {
  const dir = mkdtempSync(join(tmpdir(), 'theme-v2-'))
  try {
    const file = join(dir, 'a.ts')
    cpSync(join(here, '..', 'consumer-app', 'src', 'main.ts'), file)
    const script = join(here, 'theme-v2.mjs')
    const out = execFileSync('node', [script, dir], { encoding: 'utf8' })
    assert.match(out, /applyTenantTheme\(\)\s+commented/)
    assert.match(out, /nothing written/)
    assert.equal(spawnSync('node', [script, dir, '--check']).status, 1)
    execFileSync('node', [script, dir, '--write'])
    assert.match(readFileSync(file, 'utf8'), /TODO\(theme-v2\)/)
    assert.equal(spawnSync('node', [script]).status, 2)
    assert.throws(() => filesIn(join(dir, 'missing')), /Nothing at/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
