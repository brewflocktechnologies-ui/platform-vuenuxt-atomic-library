import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { main } from '../src/cli'
import { readPackageDir } from '../src/node'
import { renderReport, diffVars } from '../src/report'
import { compile } from '../src/compile'
import { validate } from '../src/validate'
import { fixturesDir, loadFixture } from './helpers'

const tmp = mkdtempSync(join(tmpdir(), 'theme-engine-'))
afterAll(() => rmSync(tmp, { recursive: true, force: true }))

const run = async (...args: string[]) => {
  const lines: string[] = []
  const code = await main(args, (t) => lines.push(t))
  return { code, text: lines.join('\n') }
}

const fixture = (name: string, broken = false) => join(fixturesDir, broken ? 'broken' : '', name)

describe('theme-engine validate', () => {
  it('exits 0 for a good package and says so', async () => {
    const r = await run('validate', fixture('trailhead'))
    expect(r.code).toBe(0)
    expect(r.text).toContain('Valid. 0 warnings.')
  })

  it('exits 1 and lists every problem for a broken one', async () => {
    const r = await run('validate', fixture('low-contrast', true))
    expect(r.code).toBe(1)
    expect(r.text).toMatch(/error contrast-too-low:/)
    expect(r.text).toMatch(/Not valid\. \d+ errors/)
  })

  it('prints JSON with --json', async () => {
    const r = await run('validate', fixture('alias-missing', true), '--json')
    const json = JSON.parse(r.text)
    expect(json.ok).toBe(false)
    expect(json.errors[0].code).toBe('alias-missing')
    expect(json.errors[0].file).toBe('tokens/base.tokens.json')
  })

  it('applies the stage', async () => {
    expect((await run('validate', fixture('stage-b-in-stage-a', true), '--stage', 'a')).code).toBe(
      1,
    )
    const b = await run('validate', fixture('stage-b-in-stage-a', true), '--stage', 'b')
    expect(b.text).not.toContain('policy-stage')
  })

  it('reads a folder with no manifest as a package with a missing file', async () => {
    const r = await run('validate', tmp)
    expect(r.code).toBe(1)
    expect(r.text).toContain('file-missing')
  })
})

describe('theme-engine compile', () => {
  it('writes the artefact and the stylesheet', async () => {
    const out = join(tmp, 'out')
    const r = await run('compile', fixture('bloom'), '--out', out)
    expect(r.code).toBe(0)
    expect(r.text).toMatch(/Compiled bloom at revision [0-9a-f]{16}\./)
    expect(readdirSync(out).sort()).toEqual(['assets', 'bloom.artifact.json', 'bloom.css'])
    expect(JSON.parse(readFileSync(join(out, 'bloom.artifact.json'), 'utf8')).tenantId).toBe(
      'bloom',
    )
  })

  it('writes nothing and exits 1 for a broken package', async () => {
    const out = join(tmp, 'never')
    const r = await run('compile', fixture('radius-too-large', true), '--out', out)
    expect(r.code).toBe(1)
    expect(r.text).toContain('Not compiled.')
    expect(() => readdirSync(out)).toThrow()
  })
})

describe('theme-engine report', () => {
  it('prints Markdown with the contrast table, and the changes against an earlier artefact', async () => {
    const earlier = compile(loadFixture('trailhead'))
    if (!earlier.ok) throw new Error('fixture must compile')
    const file = join(tmp, 'earlier.json')
    writeFileSync(
      file,
      JSON.stringify({
        ...earlier.artifact,
        revision: 'aaaaaaaaaaaaaaaa',
        vars: {
          ...earlier.artifact.vars,
          shared: { ...earlier.artifact.vars.shared, '--ui-radius': '0.125rem' },
        },
      }),
    )
    const r = await run('report', fixture('trailhead'), '--against', file)
    expect(r.code).toBe(0)
    expect(r.text).toContain('# Theme report: Trailhead Commerce')
    expect(r.text).toContain('| feedback.primary.solid | light |')
    expect(r.text).toContain('Changes since revision aaaaaaaaaaaaaaaa')
    expect(r.text).toContain('Changed --ui-radius: 0.125rem to 0.25rem')
  })

  it('shows the errors of a package that does not pass', async () => {
    const r = await run('report', fixture('hue-near-error', true))
    expect(r.code).toBe(1)
    expect(r.text).toContain('does not pass')
    expect(r.text).toContain('`hue-too-close`')
  })

  it('renders a report for a package that could not even be read', () => {
    const text = renderReport(validate({}))
    expect(text).toContain('# Theme report')
    expect(text).toContain('`file-missing`')
    expect(text).not.toContain('## Contrast')
  })

  it('lists what was added, removed and changed', () => {
    const a = { shared: { '--a': '1', '--b': '2' }, light: {}, dark: { '--d': '1' } }
    const b = { shared: { '--a': '9', '--c': '3' }, light: {}, dark: {} }
    expect(diffVars(a, b)).toEqual([
      'Changed --a: 1 to 9',
      'Removed --b (was 2)',
      'Added --c = 3',
      'Removed dark: --d (was 1)',
    ])
  })
})

describe('command line mistakes', () => {
  it('exit 2 with the usage text', async () => {
    for (const args of [
      ['validate'],
      ['validate', 'a', 'b'],
      ['validate', 'a', '--stage', 'c'],
      ['validate', 'a', '--nope'],
      ['compile', 'a'],
      ['frobnicate'],
    ]) {
      const r = await run(...args)
      expect(r.code, args.join(' ')).toBe(2)
      expect(r.text).toContain('Usage:')
    }
  })

  it('reads a package folder without a tokens folder', () => {
    expect(readPackageDir(join(tmp, 'nothing-here'))).toEqual({})
  })
})

describe('help for the mistakes a newcomer makes', () => {
  it('says plainly when the folder does not exist, and exits 2', async () => {
    for (const command of ['validate', 'report', 'put']) {
      const r = await run(command, join(tmp, 'no-such-folder'), '--store', join(tmp, 's'))
      expect(r.code).toBe(2)
      expect(r.text).toContain('was not found')
    }
  })

  it('accepts a file that starts with a byte order mark', async () => {
    const dir = join(tmp, 'with-bom')
    cpSync(fixture('trailhead'), dir, { recursive: true })
    const file = join(dir, 'manifest.json')
    writeFileSync(file, '\uFEFF' + readFileSync(file, 'utf8'))
    const r = await run('validate', dir)
    expect(r.code).toBe(0)
    expect(r.text).toContain('Valid.')
  })

  it('explains a bad tenant id in a sentence', async () => {
    const dir = join(tmp, 'bad-id')
    cpSync(fixture('trailhead'), dir, { recursive: true })
    const file = join(dir, 'manifest.json')
    writeFileSync(
      file,
      readFileSync(file, 'utf8').replace(/"tenantId": "[^"]*"/, '"tenantId": "Bad Id"'),
    )
    const r = await run('validate', dir)
    expect(r.code).toBe(1)
    expect(r.text).toContain('tenantId must be 3 to 40 characters')
    expect(r.text).not.toContain('^[a-z0-9]')
  })

  it('tells the reader that stage B is switched off on the platform', async () => {
    const b = await run('validate', fixture('trailhead'), '--stage', 'b')
    expect(b.text).toContain('stage B is checked as asked')
    expect((await run('validate', fixture('trailhead'))).text).not.toContain('stage B')
  })

  it('lists the logo, favicon and icons in the report', async () => {
    const r = await run('report', fixture('northstar'))
    expect(r.text).toContain('## Files and icons used')
    expect(r.text).toMatch(/Logo: [0-9a-f]{16}\.svg/)
    expect(r.text).toContain('Icon for brand: i-lucide-landmark')
    expect(r.text).toContain('| Pair | Mode | Contrast | Needs | Result |')
  })
})
