import { refPath } from '@brewflocktechnologies-ui/ui-tokens/dtcg'
import type { ThemeManifest } from './contract.js'
import { colorFromString } from './parse.js'
import { targetInfo, type CheckedSuggestion } from './suggestions.js'
import type { PackageFiles } from './types.js'

/**
 * Accepted suggestions become a patch to the tenant package, never a change to it. A person applies the patch in
 * the review screen, and the package is then checked again by the same code as any other package.
 *
 * Two kinds of change, matching the two ways a package can name a canonical path:
 *   `mapping`  manifest.json `mappings`: the canonical path points at the tenant's own token or colour scale
 *   `token`    a token written at the canonical path in the base token file (a shade, or a typed value)
 */
export type PatchOp =
  | { op: 'mapping'; canonical: string; alias: string }
  | { op: 'token'; path: string; type: string; value: unknown }
  | { op: 'density'; value: string }

export interface Patch {
  ops: PatchOp[]
}

export function buildPatch(suggestions: readonly CheckedSuggestion[]): Patch {
  const ops: PatchOp[] = []
  for (const s of suggestions) {
    const info = targetInfo(s.canonicalTarget)
    if (!info) continue
    const alias = refPath(s.proposedValue)
    if (info.kind === 'enum') ops.push({ op: 'density', value: String(s.proposedValue) })
    else if (alias && !info.shadeOf)
      ops.push({ op: 'mapping', canonical: s.canonicalTarget, alias })
    else {
      const raw = s.proposedValue
      const value = typeof raw === 'string' && !alias ? (colorFromString(raw) ?? raw) : raw
      const type = info.kind === 'scale' ? 'color' : info.kind
      ops.push({ op: 'token', path: s.canonicalTarget, type, value })
    }
  }
  return { ops }
}

export type ApplyResult = { ok: true; files: PackageFiles } | { ok: false; reason: string }

/** A path that names one of these would reach `Object.prototype` instead of a token. */
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const text = (v: string | Uint8Array | undefined): string | undefined =>
  v instanceof Uint8Array ? new TextDecoder().decode(v) : v

const DEFAULT_FILE = 'tokens/base.tokens.json'

/** Applies a patch to the package files and returns new files. The input is not changed. */
export function applyPatch(files: PackageFiles, patch: Patch): ApplyResult {
  let manifest: ThemeManifest
  try {
    manifest = JSON.parse(text(files['manifest.json']) ?? '') as ThemeManifest
  } catch {
    return { ok: false, reason: 'manifest.json cannot be read' }
  }
  const file = manifest.tokens?.base ?? DEFAULT_FILE
  let tokens: Record<string, unknown> = {}
  const existing = text(files[file])
  if (existing !== undefined) {
    try {
      const parsed: unknown = JSON.parse(existing)
      if (!isObject(parsed)) return { ok: false, reason: `${file} is not an object` }
      tokens = parsed
    } catch {
      return { ok: false, reason: `${file} cannot be read` }
    }
  }
  let tokensChanged = false
  for (const op of patch.ops) {
    if (op.op === 'mapping')
      manifest.mappings = { ...manifest.mappings, [op.canonical]: `{${op.alias}}` }
    else if (op.op === 'density') manifest.density = op.value as ThemeManifest['density']
    else {
      const parts = op.path.split('.')
      if (parts.some((part) => FORBIDDEN_KEYS.has(part)))
        return { ok: false, reason: `${op.path} is not a token path` }
      let node = tokens
      for (const part of parts.slice(0, -1)) {
        const next = Object.hasOwn(node, part) ? node[part] : undefined
        if (next === undefined) node = node[part] = {}
        else if (isObject(next) && !('$value' in next)) node = next
        else return { ok: false, reason: `${op.path} sits below a token, so it cannot be written` }
      }
      node[parts[parts.length - 1]!] = { $type: op.type, $value: op.value }
      tokensChanged = true
    }
  }
  const out: PackageFiles = { ...files }
  if (tokensChanged) {
    out[file] = `${JSON.stringify(tokens, null, 2)}\n`
    if (!manifest.tokens?.base) manifest.tokens = { ...manifest.tokens, base: file }
  }
  out['manifest.json'] = `${JSON.stringify(manifest, null, 2)}\n`
  return { ok: true, files: out }
}
