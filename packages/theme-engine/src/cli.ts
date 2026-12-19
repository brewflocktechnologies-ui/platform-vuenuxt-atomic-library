import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { compileFontFaces } from './assets/font.js'
import { compile, compileToCss } from './compile.js'
import { CONTRACT, type ThemeArtifact } from './contract.js'
import { nodeFontReader, readPackageDir } from './node.js'
import { renderReport } from './report.js'
import type { Problem } from './types.js'
import { validate } from './validate.js'

const USAGE = `theme-engine: turn a tenant's design tokens and assets into a theme artefact

Usage:
  theme-engine validate <dir> [--stage a|b] [--json]
  theme-engine compile <dir> --out <dir> [--stage a|b] [--base /themes]
  theme-engine report <dir> [--stage a|b] [--against <artifact.json>]
  theme-engine --help
  theme-engine --version

Exit code: 0 when the package is valid, 1 when it has an error, 2 when the command line is wrong.
Contract: ${CONTRACT.package} -> ${CONTRACT.artifact} (canonical ${CONTRACT.canonical}, DTCG ${CONTRACT.dtcg})
`

interface Parsed {
  command: string
  dir?: string
  stage: 'a' | 'b'
  json: boolean
  out?: string
  against?: string
  base?: string
  error?: string
}

function parseArgs(args: string[]): Parsed {
  const result: Parsed = { command: args[0] ?? '', stage: 'a', json: false }
  for (let i = 1; i < args.length; i++) {
    const a = args[i] as string
    const value = () => args[++i]
    if (a === '--json') result.json = true
    else if (a === '--stage') {
      const v = value()
      if (v === 'a' || v === 'b') result.stage = v
      else result.error = `--stage must be a or b, not "${v ?? ''}".`
    } else if (a === '--out') result.out = value()
    else if (a === '--against') result.against = value()
    else if (a === '--base') result.base = value()
    else if (a.startsWith('--')) result.error = `Unknown option ${a}.`
    else if (result.dir === undefined) result.dir = a
    else result.error = `Unexpected argument ${a}.`
  }
  return result
}

const line = (p: Problem) =>
  `${p.severity} ${p.code}: ${p.message}${p.file ? ` [${p.file}${p.line ? `:${p.line}` : ''}]` : p.path ? ` [${p.path}]` : ''}${p.suggestion ? ` ${p.suggestion}` : ''}`

/** Returns the process exit code. */
export async function main(
  args: string[],
  out: (text: string) => void = console.log,
): Promise<number> {
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    out(USAGE)
    return 0
  }
  if (args.includes('--version')) {
    out(
      `${CONTRACT.package} ${CONTRACT.artifact} canonical-${CONTRACT.canonical} dtcg-${CONTRACT.dtcg}`,
    )
    return 0
  }
  const opts = parseArgs(args)
  if (!['validate', 'compile', 'report'].includes(opts.command)) {
    out(`Unknown command "${opts.command}".\n\n${USAGE}`)
    return 2
  }
  if (opts.error || !opts.dir) {
    out(`${opts.error ?? 'A package folder is needed.'}\n\n${USAGE}`)
    return 2
  }
  if (opts.command === 'compile' && !opts.out) {
    out(`compile needs --out <dir>.\n\n${USAGE}`)
    return 2
  }

  const files = readPackageDir(opts.dir)
  const options = { stage: opts.stage, fontReader: nodeFontReader }

  if (opts.command === 'validate') {
    const r = validate(files, options)
    if (opts.json)
      out(
        JSON.stringify(
          { ok: r.ok, errors: r.errors, warnings: r.warnings, report: r.report },
          null,
          2,
        ),
      )
    else {
      for (const p of [...r.errors, ...r.warnings]) out(line(p))
      out(
        r.ok
          ? `Valid. ${r.warnings.length} warnings.`
          : `Not valid. ${r.errors.length} errors, ${r.warnings.length} warnings.`,
      )
    }
    return r.ok ? 0 : 1
  }

  if (opts.command === 'compile') {
    const r = compile(files, options)
    if (!r.ok) {
      for (const p of [...r.errors, ...r.warnings]) out(line(p))
      out(`Not compiled. ${r.errors.length} errors.`)
      return 1
    }
    mkdirSync(opts.out as string, { recursive: true })
    const base = r.artifact.tenantId
    writeFileSync(
      join(opts.out as string, `${base}.artifact.json`),
      JSON.stringify(r.artifact, null, 2) + '\n',
    )
    writeFileSync(join(opts.out as string, `${base}.css`), compileToCss(r.artifact) + '\n')
    if (r.artifact.fonts?.length)
      writeFileSync(
        join(opts.out as string, `${base}.fonts.css`),
        compileFontFaces(
          { ...r.artifact, fonts: r.artifact.fonts, assets: r.artifact.assets },
          { baseUrl: opts.base },
        ) + '\n',
      )
    const stored = Object.entries(r.outputs)
    if (stored.length) mkdirSync(join(opts.out as string, 'assets'), { recursive: true })
    for (const [name, bytes] of stored)
      writeFileSync(join(opts.out as string, 'assets', name), bytes)
    out(`Compiled ${base} at revision ${r.artifact.revision}.`)
    return 0
  }

  // report
  const r = validate(files, options)
  const compiled = compile(files, options)
  const artifact = compiled.ok ? compiled.artifact : undefined
  let previous: ThemeArtifact | undefined
  if (opts.against) previous = JSON.parse(readFileSync(opts.against, 'utf8')) as ThemeArtifact
  out(renderReport(r, { artifact, previous }))
  return r.ok ? 0 : 1
}
