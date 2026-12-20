import {
  makeAuditEvent,
  type AuditAction,
  type AuditEvent,
  type AuditResult,
  type MappingDecision,
} from './audit.js'
import type { ThemeArtifact } from './contract.js'
import { makeThemeEvent, type ThemeEvent } from './events.js'
import type { Person } from './lifecycle.js'
import { recheckArtifact } from './recheck.js'
import { authorize, type Command } from './roles.js'
import { sha256Hex, sha256Integrity } from './sha256.js'
import { StoreError, type Pointer, type ThemeStore } from './store.js'
import { verifyArtifact, verifyAssetBytes } from './verify.js'

/** Why an operation did not happen. A code for tools, and a plain sentence for people. */
export type OperationCode =
  | 'unauthorized'
  | 'not-approved'
  | 'invalid-input'
  | 'same-person'
  | 'artifact-missing'
  | 'artifact-invalid'
  | 'asset-missing'
  | 'asset-mismatch'
  | 'contrast-too-low'
  | 'css-too-large'
  | 'already-published'
  | 'conflict'
  | 'no-pointer'
  | 'no-previous'
  | 'audit-failed'
  | 'health-failed'

export interface Failure {
  ok: false
  code: OperationCode
  message: string
}
const fail = (code: OperationCode, message: string): Failure => ({ ok: false, code, message })

export interface Deps {
  store: ThemeStore
  /** The secret salt of the tenant hash in audit lines and events. */
  salt: string
  now?: () => Date
  /** Receives `theme.published` and `theme.rollback`. Errors in it are ignored. */
  onEvent?: (event: ThemeEvent) => void
  kitVersion?: string
}

const clock = (d: Deps) => d.now?.() ?? new Date()

/**
 * Reads a stored revision and checks it as a service would before serving it: its shape and content hash,
 * every stored file against its listed hash, and today's contrast and size rules.
 */
export async function verifyStored(
  store: ThemeStore,
  tenantId: string,
  revision: string,
): Promise<{ ok: true; artifact: ThemeArtifact } | Failure> {
  let raw: ThemeArtifact | null
  try {
    raw = await store.getArtifact(tenantId, revision)
  } catch (e) {
    return fail('artifact-invalid', `The artefact could not be read: ${requestFailure(e)}`)
  }
  if (!raw) return fail('artifact-missing', `Revision ${revision} is not stored for this tenant.`)
  const checked = verifyArtifact(raw, { tenantId, revision })
  if (!checked.ok) return fail('artifact-invalid', `The artefact is not valid: ${checked.reason}.`)
  for (const asset of checked.artifact.assets) {
    const bytes = await store.getAsset(tenantId, revision, asset.path).catch(() => null)
    if (!bytes) return fail('asset-missing', `The file ${asset.path} is listed but not stored.`)
    if (!verifyAssetBytes(asset, bytes))
      return fail(
        'asset-mismatch',
        `The file ${asset.path} does not match the hash the artefact lists.`,
      )
  }
  const problems = recheckArtifact(checked.artifact)
  if (problems.length) return fail(problems[0]!.code, problems.map((p) => p.message).join(' '))
  return { ok: true, artifact: checked.artifact }
}

type AuditExtra = Partial<
  Pick<
    AuditEvent,
    'reason' | 'sourceHashes' | 'reportHash' | 'approvedBy' | 'model' | 'prompt' | 'run'
  >
> & { mappingDecisions?: MappingDecision[] }

async function record(
  d: Deps,
  tenantId: string,
  revision: string,
  action: AuditAction,
  actor: Person,
  result: AuditResult,
  extra: AuditExtra = {},
): Promise<void> {
  await d.store.appendAudit(
    tenantId,
    makeAuditEvent({
      tenantId,
      salt: d.salt,
      revision,
      action,
      actor,
      result,
      now: clock(d),
      ...extra,
    }),
  )
}

/** Writes the line for a refused or failed attempt. A failure to write it must not hide the first failure. */
async function recordFailure(
  d: Deps,
  tenantId: string,
  revision: string,
  action: AuditAction,
  actor: Person,
  f: Failure,
  extra: AuditExtra = {},
): Promise<Failure> {
  const result: AuditResult =
    f.code === 'unauthorized' || f.code === 'same-person' ? 'refused' : 'failed'
  await record(d, tenantId, revision, action, actor, result, { reason: f.code, ...extra }).catch(
    () => undefined,
  )
  return f
}

function send(
  d: Deps,
  name: 'theme.published' | 'theme.rollback',
  tenantId: string,
  revision: string,
) {
  try {
    d.onEvent?.(
      makeThemeEvent(name, {
        tenantId,
        salt: d.salt,
        revision,
        outcome: 'current',
        ...(d.kitVersion && { kitVersion: d.kitVersion }),
      }),
    )
  } catch {
    /* telemetry must not break an operation */
  }
}

const refuse = (actor: Person, command: Command): Failure | null =>
  authorize(actor.role, { command })
    ? null
    : fail('unauthorized', `The role "${actor.role}" may not run "${command}".`)

export interface PublishInput {
  tenantId: string
  revision: string
  actor: Person
  /** The id of the person who approved this revision. Needed. */
  approvedBy: string
  /** A high risk tenant needs the publisher to be someone other than the approver. */
  highRisk?: boolean
  /** 1 to 50: send this share of sessions to the revision and leave the pointer where it is. */
  canaryPercent?: number
  sourceHash?: string
  mappingDecisions?: MappingDecision[]
  model?: { name: string; version: string }
  prompt?: { name: string; version: string }
}

export type PublishResult =
  { ok: true; pointer: Pointer; artifact: ThemeArtifact; canary: boolean } | Failure

/**
 * Publishes a stored revision: checks it again (hashes, every file, today's rules), moves the pointer in one
 * compare and set, and writes the audit line. A refusal or a failure is written to the audit log too.
 */
export async function publishTheme(d: Deps, input: PublishInput): Promise<PublishResult> {
  const { tenantId, revision, actor } = input
  const audit = {
    approvedBy: input.approvedBy,
    ...(input.sourceHash && { sourceHashes: { source: input.sourceHash } }),
  }
  const denied = refuse(actor, 'publish')
  if (denied) return recordFailure(d, tenantId, revision, 'publish', actor, denied, audit)
  if (!input.approvedBy)
    return recordFailure(
      d,
      tenantId,
      revision,
      'publish',
      actor,
      fail('invalid-input', 'A publish needs the id of the approver.'),
    )
  if (input.highRisk && input.approvedBy === actor.id)
    return recordFailure(
      d,
      tenantId,
      revision,
      'publish',
      actor,
      fail(
        'same-person',
        'For a high risk tenant, the person who approved a theme may not publish it.',
      ),
      audit,
    )

  const verified = await verifyStored(d.store, tenantId, revision)
  if (!verified.ok) return recordFailure(d, tenantId, revision, 'publish', actor, verified, audit)
  const { artifact } = verified
  const reportHash = sha256Hex(JSON.stringify(artifact.report)).slice(0, 16)

  const current = await d.store.getPointer(tenantId)
  if (current?.revision === revision && !input.canaryPercent)
    return recordFailure(
      d,
      tenantId,
      revision,
      'publish',
      actor,
      fail('already-published', 'This revision is already the one served.'),
      audit,
    )

  let pointer: Pointer
  try {
    if (input.canaryPercent !== undefined) {
      if (!current)
        throw new StoreError('invalid-canary', 'A canary needs a revision that is already served.')
      pointer = await d.store.setCanary(
        tenantId,
        { revision, percent: input.canaryPercent },
        current.revision,
      )
    } else pointer = await d.store.setPointer(tenantId, revision, current?.revision ?? null)
  } catch (e) {
    const code: OperationCode =
      e instanceof StoreError && e.code === 'conflict' ? 'conflict' : 'invalid-input'
    return recordFailure(
      d,
      tenantId,
      revision,
      'publish',
      actor,
      fail(code, (e as Error).message),
      audit,
    )
  }

  try {
    await record(d, tenantId, revision, 'publish', actor, 'ok', {
      ...audit,
      sourceHashes: { ...(input.sourceHash && { source: input.sourceHash }), artifact: revision },
      reportHash,
      ...(input.mappingDecisions && { mappingDecisions: input.mappingDecisions }),
      ...(input.model && { model: input.model }),
      ...(input.prompt && { prompt: input.prompt }),
    })
  } catch (e) {
    // Do not leave a change that has no record. Put the pointer back when there is somewhere to put it.
    if (current && input.canaryPercent === undefined)
      await d.store
        .setPointer(tenantId, current.revision, revision, { discardCurrent: true })
        .catch(() => undefined)
    else if (current)
      await d.store.setCanary(tenantId, null, current.revision).catch(() => undefined)
    return fail(
      'audit-failed',
      `The audit line could not be written, so the change was undone where possible: ${requestFailure(e)}`,
    )
  }
  if (input.canaryPercent === undefined) send(d, 'theme.published', tenantId, revision)
  return { ok: true, pointer, artifact, canary: input.canaryPercent !== undefined }
}

export interface RollbackInput {
  tenantId: string
  actor: Person
  /** A stored revision to go back to. Default: the newest earlier one. */
  to?: string
}

export type RollbackResult = { ok: true; from: string; to: string; pointer: Pointer } | Failure

/**
 * Moves the pointer back to the previous good revision, or to a chosen stored one. The revision rolled back
 * from is left out of the history, so a second rollback does not return to it. It takes seconds: the time
 * budget for a rollback is the pointer's cache lifetime, which is set by the app.
 */
export async function rollbackTheme(d: Deps, input: RollbackInput): Promise<RollbackResult> {
  const { tenantId, actor } = input
  const denied = refuse(actor, 'rollback')
  const current = await d.store.getPointer(tenantId).catch(() => null)
  const label = input.to ?? current?.previous[0] ?? current?.revision ?? 'none'
  if (denied) return recordFailure(d, tenantId, label, 'rollback', actor, denied)
  if (!current)
    return recordFailure(
      d,
      tenantId,
      label,
      'rollback',
      actor,
      fail('no-pointer', 'This tenant has nothing published, so there is nothing to roll back.'),
    )
  const target = input.to ?? current.previous[0]
  if (!target)
    return recordFailure(
      d,
      tenantId,
      current.revision,
      'rollback',
      actor,
      fail('no-previous', 'There is no earlier revision to go back to.'),
    )
  if (target === current.revision)
    return recordFailure(
      d,
      tenantId,
      target,
      'rollback',
      actor,
      fail('invalid-input', 'That revision is the one already served.'),
    )

  const verified = await verifyStored(d.store, tenantId, target)
  if (!verified.ok) return recordFailure(d, tenantId, target, 'rollback', actor, verified)
  let pointer: Pointer
  try {
    pointer = await d.store.setPointer(tenantId, target, current.revision, { discardCurrent: true })
  } catch (e) {
    const code: OperationCode =
      e instanceof StoreError && e.code === 'conflict' ? 'conflict' : 'invalid-input'
    return recordFailure(d, tenantId, target, 'rollback', actor, fail(code, (e as Error).message))
  }
  try {
    await record(d, tenantId, target, 'rollback', actor, 'ok', {
      sourceHashes: { artifact: target },
      reportHash: sha256Hex(JSON.stringify(verified.artifact.report)).slice(0, 16),
    })
  } catch (e) {
    return fail(
      'audit-failed',
      `The pointer moved back to ${target}, but the audit line could not be written: ${requestFailure(e)}`,
    )
  }
  send(d, 'theme.rollback', tenantId, target)
  return { ok: true, from: current.revision, to: target, pointer }
}

// ---- health check -------------------------------------------------------------------------------------

export interface FetchReply {
  status: number
  headers: Record<string, string | string[] | undefined>
  body: Uint8Array
}
/** Fetches one address. The default for Node (`nodeFetcher`) lets the caller choose the `Host` header. */
export type Fetcher = (
  url: string,
  init?: { headers?: Record<string, string> },
) => Promise<FetchReply>

export interface HealthCheck {
  name: string
  ok: boolean
  detail: string
}
export interface HealthResult {
  ok: boolean
  checks: HealthCheck[]
}

export interface HealthInput {
  artifact: ThemeArtifact
  fetcher: Fetcher
  /** The app's address, such as `http://127.0.0.1:3000`. */
  url: string
  /** The `Host` header that selects the tenant, when the app picks tenants by host. */
  host?: string
  /** A page of the app to request. Default `/`. */
  path?: string
  /** Where the module serves theme files. Default `/_theme`. */
  assetsBase?: string
}

const text = (b: Uint8Array) => new TextDecoder().decode(b)
const attr = (tag: string, name: string): string | undefined =>
  new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1]

/**
 * Asks the running app for the tenant's page and checks what a reader would get: the page renders this revision,
 * it did not fall back, the stylesheet matches its integrity value, every stored file is served with the bytes
 * the artefact lists, and today's contrast rules still hold. Contrast in the rendered page is measured by the
 * browser tests, not here.
 */
/** Says why a request failed. Node's connection errors often have an empty message, so the code is used. */
export function requestFailure(e: unknown): string {
  const err = e as { message?: string; code?: string; errors?: Array<{ code?: string }> }
  const code = err.code ?? err.errors?.find((x) => x.code)?.code
  const known: Record<string, string> = {
    ECONNREFUSED: 'could not connect: nothing is listening at that address',
    ENOTFOUND: 'the host name was not found',
    EAI_AGAIN: 'the host name was not found',
    ETIMEDOUT: 'the connection timed out',
    ECONNRESET: 'the connection was closed by the app',
  }
  if (code && known[code]) return known[code]
  if (err.message) return err.message
  return code ? `failed (${code})` : 'no reason was given'
}

export async function checkHealth(h: HealthInput): Promise<HealthResult> {
  const { artifact, fetcher } = h
  const headers = h.host ? { host: h.host } : undefined
  const get = (path: string) =>
    fetcher(new URL(path, h.url).toString(), headers ? { headers } : undefined)
  const checks: HealthCheck[] = []
  const add = (name: string, ok: boolean, detail: string) => checks.push({ name, ok, detail })

  let page: FetchReply | undefined
  try {
    page = await get(h.path ?? '/')
  } catch (e) {
    add('page', false, `The page could not be requested: ${requestFailure(e)}`)
  }
  if (page) {
    add('page', page.status === 200, `The page answered ${page.status}.`)
    const html = text(page.body)
    const htmlTag = /<html\b[^>]*>/.exec(html)?.[0] ?? ''
    const revision = attr(htmlTag, 'data-theme-revision')
    const tenant = attr(htmlTag, 'data-theme-tenant')
    add(
      'revision',
      revision === artifact.revision && tenant === artifact.tenantId,
      revision === artifact.revision && tenant === artifact.tenantId
        ? `The page renders revision ${artifact.revision}.`
        : `The page renders ${tenant ?? 'no tenant'} at ${revision ?? 'no revision'}, not ${artifact.tenantId} at ${artifact.revision}.`,
    )
    const source = page.headers['x-theme-source']
    add(
      'not-degraded',
      !source,
      source ? `The page used a fallback (${String(source)}).` : 'The page did not use a fallback.',
    )

    const links = [...html.matchAll(/<link\b[^>]*>/g)].map((m) => m[0])
    const sheet = links.find(
      (l) =>
        attr(l, 'rel') === 'stylesheet' &&
        (attr(l, 'href') ?? '').includes(`/${artifact.tenantId}/${artifact.revision}`),
    )
    if (!sheet) add('stylesheet', false, "The page has no link to this revision's stylesheet.")
    else {
      try {
        const css = await get(attr(sheet, 'href') as string)
        const integrity = attr(sheet, 'integrity')
        add(
          'stylesheet',
          css.status === 200 && integrity === sha256Integrity(css.body),
          css.status !== 200
            ? `The stylesheet answered ${css.status}.`
            : integrity === sha256Integrity(css.body)
              ? 'The stylesheet matches its integrity value.'
              : 'The stylesheet does not match its integrity value.',
        )
      } catch (e) {
        add('stylesheet', false, `The stylesheet could not be requested: ${requestFailure(e)}`)
      }
    }
  }

  const base = h.assetsBase ?? '/_theme'
  const bad: string[] = []
  for (const asset of artifact.assets) {
    try {
      const r = await get(`${base}/${artifact.tenantId}/${artifact.revision}/${asset.path}`)
      if (r.status !== 200) bad.push(`${asset.path} answered ${r.status}`)
      else if (!verifyAssetBytes(asset, r.body))
        bad.push(`${asset.path} has other bytes than listed`)
    } catch (e) {
      bad.push(`${asset.path} could not be requested (${requestFailure(e)})`)
    }
  }
  add(
    'files',
    bad.length === 0,
    bad.length
      ? bad.join('; ') + '.'
      : `${artifact.assets.length} stored files are served as listed.`,
  )

  const problems = recheckArtifact(artifact)
  add(
    'contrast',
    problems.length === 0,
    problems.length
      ? problems.map((p) => p.message).join(' ')
      : "Contrast and size pass today's rules.",
  )
  return { ok: checks.every((c) => c.ok), checks }
}

export interface VerifiedPublishInput extends PublishInput {
  health: Omit<HealthInput, 'artifact'>
  /** Tries before the check is called failed, to let a cached pointer expire. Default 1. */
  attempts?: number
  /** Waits between tries. Default none. */
  wait?: () => Promise<void>
}

export type VerifiedPublishResult =
  | { ok: true; publish: Extract<PublishResult, { ok: true }>; health: HealthResult }
  | { ok: false; stage: 'publish'; failure: Failure }
  | { ok: false; stage: 'health'; health: HealthResult; rolledBack: RollbackResult }

/** Publishes, checks the running app, and rolls back by itself when the check fails. */
export async function publishAndVerify(
  d: Deps,
  input: VerifiedPublishInput,
): Promise<VerifiedPublishResult> {
  const published = await publishTheme(d, input)
  if (!published.ok) return { ok: false, stage: 'publish', failure: published }
  let health: HealthResult = { ok: false, checks: [] }
  for (let i = 0; i < (input.attempts ?? 1); i++) {
    if (i > 0) await input.wait?.()
    health = await checkHealth({ ...input.health, artifact: published.artifact })
    if (health.ok) break
  }
  await record(
    d,
    input.tenantId,
    input.revision,
    'check',
    input.actor,
    health.ok ? 'ok' : 'failed',
    health.ok ? {} : { reason: 'health-failed' },
  ).catch(() => undefined)
  if (health.ok) return { ok: true, publish: published, health }
  // A failed canary never moved the pointer, so ending the canary is the whole rollback.
  const rolledBack = published.canary
    ? await endCanary(d, input, published)
    : await rollbackTheme(d, { tenantId: input.tenantId, actor: input.actor })
  return { ok: false, stage: 'health', health, rolledBack }
}

async function endCanary(
  d: Deps,
  input: PublishInput,
  published: Extract<PublishResult, { ok: true }>,
): Promise<RollbackResult> {
  await d.store.setCanary(input.tenantId, null, published.pointer.revision).catch(() => undefined)
  return {
    ok: true,
    from: input.revision,
    to: published.pointer.revision,
    pointer: { ...published.pointer, canary: undefined } as Pointer,
  }
}
