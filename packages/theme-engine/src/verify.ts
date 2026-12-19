import { assertSafeVars } from './compile.js'
import type { ArtifactAsset, ArtifactFont, ThemeArtifact } from './contract.js'
import { sha256Hex, sha256Integrity } from './sha256.js'

export type VerifyResult = { ok: true; artifact: ThemeArtifact } | { ok: false; reason: string }

const TENANT = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/
const REVISION = /^[0-9a-f]{16}$/
const STORED = /^[0-9a-f]{16}\.[a-z0-9]{2,5}$/
const INTEGRITY = /^sha256-[A-Za-z0-9+/]{43}=$/
const FAMILY = /^[A-Za-z0-9 _-]{1,64}$/
const KINDS = new Set(['logo', 'logo-dark', 'favicon', 'font', 'icon'])
const LOCAL = new Set(['Arial', 'Times New Roman', 'Courier New'])

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

function problemWithAsset(a: unknown): string | null {
  if (!isObject(a)) return 'an asset is not an object'
  if (typeof a.kind !== 'string' || !KINDS.has(a.kind)) return 'an asset has an unknown kind'
  if (typeof a.path !== 'string' || !STORED.test(a.path)) return 'an asset has an unsafe file name'
  if (typeof a.hash !== 'string' || !INTEGRITY.test(a.hash)) return 'an asset has no valid hash'
  if (!Number.isInteger(a.bytes) || (a.bytes as number) < 0) return 'an asset has no valid size'
  return null
}

function problemWithFont(f: unknown, assets: ArtifactAsset[]): string | null {
  if (!isObject(f)) return 'a font is not an object'
  if (typeof f.family !== 'string' || !FAMILY.test(f.family)) return 'a font has an unsafe family'
  if (!isNumber(f.weight) || f.weight < 1 || f.weight > 1000) return 'a font has no valid weight'
  if (f.style !== 'normal' && f.style !== 'italic') return 'a font has no valid style'
  if (f.display !== 'swap') return 'a font has no valid display'
  if (typeof f.asset !== 'string' || !assets.some((a) => a.path === f.asset && a.kind === 'font'))
    return 'a font points at a file that is not listed'
  const fb = f.fallback
  if (fb !== undefined) {
    if (!isObject(fb)) return 'a font has a bad fallback'
    if (typeof fb.family !== 'string' || !FAMILY.test(fb.family))
      return 'a fallback has an unsafe family'
    if (typeof fb.local !== 'string' || !LOCAL.has(fb.local))
      return 'a fallback uses an unknown local font'
    for (const k of ['sizeAdjust', 'ascentOverride', 'descentOverride', 'lineGapOverride'])
      if (!isNumber(fb[k]) || (fb[k] as number) < 0 || (fb[k] as number) > 1000)
        return 'a fallback has a value out of range'
  }
  return null
}

/**
 * Checks an artefact that came from a store or over the network, before anything renders it: its shape, that
 * every variable is one the compiler writes, that every file name and hash is well formed, and that `revision`
 * is the hash of its content. Returns the reason in plain words on failure, never a partly trusted artefact.
 */
export function verifyArtifact(
  input: unknown,
  expected: { tenantId?: string; revision?: string } = {},
): VerifyResult {
  const no = (reason: string): VerifyResult => ({ ok: false, reason })
  if (!isObject(input)) return no('it is not an object')
  const a = input
  if (a.schema !== 'theme-artifact/1') return no('its schema is not theme-artifact/1')
  if (typeof a.tenantId !== 'string' || !TENANT.test(a.tenantId))
    return no('its tenantId is not valid')
  if (typeof a.name !== 'string' || a.name.length < 1 || a.name.length > 80)
    return no('its name is not valid')
  if (typeof a.revision !== 'string' || !REVISION.test(a.revision))
    return no('its revision is not valid')
  if (a.contract !== '1') return no('its contract is not 1')
  if (a.stage !== 'a' && a.stage !== 'b') return no('its stage is not valid')
  if (a.density !== 'comfortable' && a.density !== 'compact') return no('its density is not valid')
  if (!isObject(a.source) || typeof a.source.hash !== 'string' || !INTEGRITY.test(a.source.hash))
    return no('its source hash is not valid')
  if (!isObject(a.vars)) return no('it has no vars')
  for (const k of ['shared', 'light', 'dark'] as const) {
    const group = a.vars[k]
    if (!isObject(group)) return no(`vars.${k} is missing`)
    try {
      assertSafeVars(group as Record<string, string>)
    } catch (e) {
      return no(`vars.${k} has an unsafe entry: ${(e as Error).message}`)
    }
  }
  if (!Array.isArray(a.assets)) return no('it has no assets list')
  for (const x of a.assets) {
    const p = problemWithAsset(x)
    if (p) return no(p)
  }
  const assets = a.assets as ArtifactAsset[]
  for (const key of ['fonts', 'icons'] as const)
    if (a[key] !== undefined && !Array.isArray(a[key])) return no(`${key} is not a list`)
  for (const f of (a.fonts as unknown[] | undefined) ?? []) {
    const p = problemWithFont(f, assets)
    if (p) return no(p)
  }
  if (!isObject(a.report)) return no('it has no report')

  const content = {
    contract: a.contract,
    stage: a.stage,
    density: a.density,
    vars: a.vars,
    assets: a.assets,
    fonts: (a.fonts as ArtifactFont[] | undefined) ?? [],
    icons: (a.icons as unknown[] | undefined) ?? [],
  }
  if (sha256Hex(JSON.stringify(content)).slice(0, 16) !== a.revision)
    return no('its revision does not match its content')
  if (expected.tenantId !== undefined && a.tenantId !== expected.tenantId)
    return no('it belongs to another tenant')
  if (expected.revision !== undefined && a.revision !== expected.revision)
    return no('it is not the revision that was asked for')
  return { ok: true, artifact: input as unknown as ThemeArtifact }
}

/** True when the bytes are the file the artefact lists: same size and the same SHA-256. */
export function verifyAssetBytes(asset: ArtifactAsset, bytes: Uint8Array): boolean {
  return bytes.length === asset.bytes && sha256Integrity(bytes) === asset.hash
}
