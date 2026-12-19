import { cacheIdentity, sha256Hex, verifyArtifact } from '@brewflocktechnologies-ui/theme-engine'
import type { ThemeArtifact } from '@brewflocktechnologies-ui/theme-engine'
import type { ThemeReasonCode } from '@brewflocktechnologies-ui/theme-engine'
import type { RequestTheme, ThemeHooks, ThemeMode, ThemeOrigin } from '../types.js'

const TENANT = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/

/** Changes when any stored file of the tenant changes, so a cache key notices a new logo or font. */
export const assetVersion = (a: ThemeArtifact | null): string =>
  a && a.assets.length ? sha256Hex(JSON.stringify(a.assets)).slice(0, 8) : 'none'

export const themeKeyFor = (a: ThemeArtifact | null, mode: ThemeMode): string =>
  cacheIdentity(
    { tenantId: a?.tenantId ?? 'baseline', revision: a?.revision ?? 'baseline' },
    mode,
    assetVersion(a),
  )

type Attempt =
  { ok: true; artifact: ThemeArtifact } | { ok: false; reason: string; code: ThemeReasonCode }

/** How long one read from the store may take before the request moves on to the fallback. */
export const READ_TIMEOUT_MS = 2000

/** Rejects when `work` takes longer than `ms`. The slow read is left to finish on its own. */
function within<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`no answer within ${ms} ms`)), ms)
  })
  return Promise.race([work, late]).finally(() => clearTimeout(timer))
}

async function attempt(
  hooks: ThemeHooks,
  tenantId: string,
  pointer: () => Promise<{ revision: string } | null>,
  label: string,
  timeoutMs: number,
): Promise<Attempt> {
  try {
    const p = await within(pointer(), timeoutMs)
    if (!p || typeof p.revision !== 'string')
      return { ok: false, reason: `${label}: no revision is set`, code: 'no-revision' }
    const raw = await within(hooks.themeSource.getArtifact(tenantId, p.revision), timeoutMs)
    if (raw == null)
      return {
        ok: false,
        reason: `${label}: revision ${p.revision} was not found`,
        code: 'not-found',
      }
    const v = verifyArtifact(raw, { tenantId, revision: p.revision })
    return v.ok
      ? { ok: true, artifact: v.artifact }
      : { ok: false, reason: `${label}: ${v.reason}`, code: 'invalid' }
  } catch (error) {
    return {
      ok: false,
      reason: `${label}: the store failed (${(error as Error).message})`,
      code: 'store-failed',
    }
  }
}

/**
 * Chooses the theme for one request. The tenant comes from the app's own hook. The artefact is fetched by the
 * revision its pointer names, and verified (shape, safe values, revision hash, same tenant) before use. If that
 * fails the last known good revision is tried, then the baseline. A partly trusted artefact is never used.
 * Nothing is kept between calls.
 */
export async function resolveTheme(
  hooks: ThemeHooks,
  event: unknown,
  mode: ThemeMode,
  options: { timeoutMs?: number } = {},
): Promise<Omit<RequestTheme, 'nonce'>> {
  const timeoutMs = options.timeoutMs ?? READ_TIMEOUT_MS
  let tenantId: string | null = null
  try {
    const t = await hooks.resolveTenant(event)
    tenantId = typeof t === 'string' && TENANT.test(t) ? t : null
  } catch {
    tenantId = null
  }
  const baseline = (reason?: string, code?: ThemeReasonCode): Omit<RequestTheme, 'nonce'> => ({
    tenantId,
    artifact: null,
    origin: 'baseline',
    ...(reason ? { degradedReason: reason } : {}),
    ...(code ? { degradedCode: code } : {}),
    mode,
    density: 'comfortable',
    themeKey: themeKeyFor(null, mode),
  })
  if (!tenantId) return baseline()

  const current = await attempt(
    hooks,
    tenantId,
    () => hooks.themeSource.getPointer(tenantId),
    'current',
    timeoutMs,
  )
  if (current.ok) return serve(current.artifact, 'current', mode)

  const lkgPointer = hooks.themeSource.getLastKnownGood
  if (lkgPointer) {
    const lkg = await attempt(
      hooks,
      tenantId,
      () => lkgPointer.call(hooks.themeSource, tenantId),
      'last known good',
      timeoutMs,
    )
    if (lkg.ok) {
      hooks.onDegraded?.({
        tenantId,
        servedWith: 'last-known-good',
        reason: current.reason,
        code: current.code,
      })
      return {
        ...serve(lkg.artifact, 'last-known-good', mode),
        degradedReason: current.reason,
        degradedCode: current.code,
      }
    }
    hooks.onDegraded?.({
      tenantId,
      servedWith: 'baseline',
      reason: `${current.reason}; ${lkg.reason}`,
      code: current.code,
    })
    return baseline(`${current.reason}; ${lkg.reason}`, current.code)
  }
  hooks.onDegraded?.({
    tenantId,
    servedWith: 'baseline',
    reason: current.reason,
    code: current.code,
  })
  return baseline(current.reason, current.code)
}

function serve(
  artifact: ThemeArtifact,
  origin: ThemeOrigin,
  mode: ThemeMode,
): Omit<RequestTheme, 'nonce'> {
  return {
    tenantId: artifact.tenantId,
    artifact,
    origin,
    mode,
    density: artifact.density,
    themeKey: themeKeyFor(artifact, mode),
  }
}
