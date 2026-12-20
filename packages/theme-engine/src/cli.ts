import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import process from 'node:process'
import { join } from 'node:path'
import { compileFontFaces } from './assets/font.js'
import { compile, compileToCss } from './compile.js'
import { CONTRACT, type ThemeArtifact } from './contract.js'
import { FileThemeStore, nodeFetcher, nodeFontReader, readPackageDir } from './node.js'
import { makeAuditEvent } from './audit.js'
import { checkHealth, publishTheme, rollbackTheme, verifyStored } from './operations.js'
import { verifyArtifact } from './verify.js'
import { isRole, type Role } from './roles.js'
import { renderReport } from './report.js'
import type { Problem } from './types.js'
import { validate } from './validate.js'

const USAGE = `theme-engine: turn a tenant's design tokens and assets into a theme artefact

Usage:
  theme-engine validate <dir> [--stage a|b] [--json]
  theme-engine compile <dir> --out <dir> [--stage a|b] [--base /themes]
  theme-engine report <dir> [--stage a|b] [--against <artifact.json>]
  theme-engine put <dir> --store <dir> [--actor <id>] [--stage a|b]
  theme-engine publish <tenant> <revision> --store <dir> --approved-by <id> [--actor <id>] [--high-risk] [--canary <1-50>]
  theme-engine rollback <tenant> --store <dir> [--to <revision>] [--actor <id>]
  theme-engine check <tenant> --store <dir> --url <app url> [--host <name>] [--path </>] [--rollback]
  theme-engine audit <tenant> --store <dir> [--json]
  theme-engine --help
  theme-engine --version

A store is a folder (see FileThemeStore). The audit tenant hash uses --salt or the THEME_EVENT_SALT variable.
--role <role> changes the role the command acts as (the default is the one the command needs).

Exit code: 0 when it worked or the package is valid, 1 when it has an error or the operation was refused, 2 when the command line is wrong.
Contract: ${CONTRACT.package} -> ${CONTRACT.artifact} (canonical ${CONTRACT.canonical}, DTCG ${CONTRACT.dtcg})
`

interface Parsed {
  command: string
  dir?: string
  second?: string
  store?: string
  url?: string
  host?: string
  path?: string
  actor?: string
  role?: string
  salt?: string
  approvedBy?: string
  to?: string
  canary?: number
  highRisk: boolean
  rollback: boolean
  stage: 'a' | 'b'
  json: boolean
  out?: string
  against?: string
  base?: string
  error?: string
}

function parseArgs(args: string[]): Parsed {
  const result: Parsed = {
    command: args[0] ?? '',
    stage: 'a',
    json: false,
    highRisk: false,
    rollback: false,
  }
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
    else if (a === '--store') result.store = value()
    else if (a === '--url') result.url = value()
    else if (a === '--host') result.host = value()
    else if (a === '--path') result.path = value()
    else if (a === '--actor') result.actor = value()
    else if (a === '--role') result.role = value()
    else if (a === '--salt') result.salt = value()
    else if (a === '--approved-by') result.approvedBy = value()
    else if (a === '--to') result.to = value()
    else if (a === '--canary') result.canary = Number(value())
    else if (a === '--high-risk') result.highRisk = true
    else if (a === '--rollback') result.rollback = true
    else if (a.startsWith('--')) result.error = `Unknown option ${a}.`
    else if (result.dir === undefined) result.dir = a
    else if (result.second === undefined && result.command === 'publish') result.second = a
    else result.error = `Unexpected argument ${a}.`
  }
  return result
}

const line = (p: Problem) =>
  `${p.severity} ${p.code}: ${p.message}${p.file ? ` [${p.file}${p.line ? `:${p.line}` : ''}]` : p.path ? ` [${p.path}]` : ''}${p.suggestion ? ` ${p.suggestion}` : ''}`

const isFolder = (path: string) => existsSync(path) && statSync(path).isDirectory()

/** A wrong folder is a mistake in the command, not a problem in a package, so it exits with 2. */
const notAFolder = (path: string, out: (text: string) => void) => {
  out(`The folder "${path}" was not found. Give the folder that holds manifest.json.`)
  return 2
}

const STAGE_B_NOTE =
  'Note: stage B is checked as asked, but the platform has it switched off. A folder that uses stage B values is refused there.'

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
  const OPERATIONS = ['put', 'publish', 'rollback', 'check', 'audit']
  if (!['validate', 'compile', 'report', ...OPERATIONS].includes(opts.command)) {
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
  if (opts.command === 'put' && !isFolder(opts.dir)) return notAFolder(opts.dir, out)
  if (OPERATIONS.includes(opts.command)) return operate(opts, out)
  if (!isFolder(opts.dir)) return notAFolder(opts.dir, out)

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
      if (opts.stage === 'b') out(STAGE_B_NOTE)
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

/** The store commands. Each acts as one role, and the store, the salt and the actor come from the options. */
async function operate(opts: Parsed, out: (text: string) => void): Promise<number> {
  const dir = opts.dir as string
  if (!opts.store) {
    out(`${opts.command} needs --store <dir>.\n\n${USAGE}`)
    return 2
  }
  const defaultRole: Record<string, Role> = {
    put: 'submitter',
    publish: 'publisher',
    rollback: 'rollbacker',
    check: 'publisher',
    audit: 'auditor',
  }
  const role = opts.role ?? defaultRole[opts.command]
  if (!role || !isRole(role)) {
    out(`"${opts.role ?? ''}" is not a role.\n\n${USAGE}`)
    return 2
  }
  const actor = { id: opts.actor ?? 'cli', role }
  const salt = opts.salt ?? process.env.THEME_EVENT_SALT ?? 'unsalted'
  if (salt === 'unsalted')
    out('Note: no --salt or THEME_EVENT_SALT, so the tenant hash in the audit log is not secret.')
  const store = new FileThemeStore(opts.store)
  const deps = { store, salt }
  const show = (m: string) => out(m)

  try {
    if (opts.command === 'put') {
      const r = compile(readPackageDir(dir), { stage: opts.stage, fontReader: nodeFontReader })
      if (!r.ok) {
        for (const p of [...r.errors, ...r.warnings]) out(line(p))
        out(`Not stored. ${r.errors.length} errors.`)
        return 1
      }
      const { artifact } = r
      await store.putArtifact(
        artifact.tenantId,
        artifact,
        Object.entries(r.outputs).map(([name, bytes]) => ({
          name: name.replace(/^assets\//, ''),
          bytes,
        })),
      )
      await store.appendAudit(
        artifact.tenantId,
        makeAuditEvent({
          tenantId: artifact.tenantId,
          salt,
          revision: artifact.revision,
          action: 'put',
          actor,
          result: 'ok',
          sourceHashes: { source: artifact.source.hash, artifact: artifact.revision },
        }),
      )
      show(`Stored ${artifact.tenantId} at revision ${artifact.revision}. It is not published.`)
      return 0
    }

    if (opts.command === 'publish') {
      const revision = opts.second
      if (!revision || !opts.approvedBy) {
        out(`publish needs a tenant, a revision and --approved-by <id>.\n\n${USAGE}`)
        return 2
      }
      const r = await publishTheme(deps, {
        tenantId: dir,
        revision,
        actor,
        approvedBy: opts.approvedBy,
        highRisk: opts.highRisk,
        ...(opts.canary !== undefined && { canaryPercent: opts.canary }),
      })
      if (!r.ok) {
        show(`Not published (${r.code}): ${r.message}`)
        return 1
      }
      show(
        r.canary
          ? `Canary: ${opts.canary}% of sessions get ${revision}. The pointer stays at ${r.pointer.revision}.`
          : `Published ${revision}. The previous revision was ${r.pointer.previous[0] ?? 'none'}.`,
      )
      return 0
    }

    if (opts.command === 'rollback') {
      const r = await rollbackTheme(deps, { tenantId: dir, actor, ...(opts.to && { to: opts.to }) })
      if (!r.ok) {
        show(`Not rolled back (${r.code}): ${r.message}`)
        return 1
      }
      show(`Rolled back ${dir} from ${r.from} to ${r.to}.`)
      return 0
    }

    if (opts.command === 'check') {
      if (!opts.url) {
        out(`check needs --url <app url>.\n\n${USAGE}`)
        return 2
      }
      const pointer = await store.getPointer(dir)
      if (!pointer) {
        show('This tenant has nothing published.')
        return 1
      }
      const audit = (ok: boolean, revision: string) =>
        store
          .appendAudit(
            dir,
            makeAuditEvent({
              tenantId: dir,
              salt,
              revision,
              action: 'check',
              actor,
              result: ok ? 'ok' : 'failed',
              ...(ok ? {} : { reason: 'health-failed' }),
            }),
          )
          .catch(() => undefined)
      const raw = await store.getArtifact(dir, pointer.revision).catch(() => null)
      const shape = verifyArtifact(raw, { tenantId: dir, revision: pointer.revision })
      if (!shape.ok) {
        show(`The published revision cannot be read: ${shape.reason}.`)
        await audit(false, pointer.revision)
        return 1
      }
      const live = await checkHealth({
        artifact: shape.artifact,
        fetcher: nodeFetcher,
        url: opts.url,
        ...(opts.host && { host: opts.host }),
        ...(opts.path && { path: opts.path }),
      })
      // What the app serves is checked above. The store is checked too: every stored file and today's rules.
      const held = await verifyStored(store, dir, pointer.revision)
      const health = {
        ok: live.ok && held.ok,
        checks: [
          ...live.checks,
          ...(held.ok ? [] : [{ name: 'store', ok: false, detail: held.message }]),
        ],
      }
      for (const c of health.checks) show(`${c.ok ? 'ok  ' : 'FAIL'} ${c.name}: ${c.detail}`)
      await audit(health.ok, pointer.revision)
      show(
        health.ok
          ? `Healthy: ${dir} at ${pointer.revision}.`
          : `Not healthy: ${dir} at ${pointer.revision}.`,
      )
      if (!health.ok && opts.rollback) {
        const r = await rollbackTheme(deps, {
          tenantId: dir,
          actor: { ...actor, role: 'rollbacker' },
        })
        show(r.ok ? `Rolled back to ${r.to}.` : `Rollback failed (${r.code}): ${r.message}`)
      }
      return health.ok ? 0 : 1
    }

    // audit
    const lines = await store.readAudit(dir)
    if (opts.json) out(JSON.stringify(lines, null, 2))
    else
      for (const e of lines)
        out(
          `${e.time} ${e.action} ${e.result} ${e.revision} by ${e.actor.id} (${e.actor.role})${e.reason ? ` ${e.reason}` : ''}`,
        )
    return 0
  } catch (e) {
    show(`Failed: ${(e as Error).message}`)
    return 1
  }
}
