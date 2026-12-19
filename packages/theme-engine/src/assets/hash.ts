import { sha256, sha256Integrity } from '../sha256.js'

const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')

export interface AssetHash {
  /** `sha256-<base64>`, also valid as a Subresource Integrity value. */
  integrity: string
  /** The first 16 hex characters of the digest, used as the stored file name. */
  name: string
}

/** Hashes the bytes of an asset. The engine never fetches anything: it only names what it was given. */
export function hashAsset(bytes: Uint8Array | string): AssetHash {
  const data = typeof bytes === 'string' ? new TextEncoder().encode(bytes) : bytes
  return { integrity: sha256Integrity(data), name: hex(sha256(data)).slice(0, 16) }
}

const BASE =
  /^(?:\/(?!\/)[A-Za-z0-9._~/-]*|https:\/\/[A-Za-z0-9.-]+(?::\d+)?(?:\/[A-Za-z0-9._~/-]*)?)$/
const SEGMENT = /^[A-Za-z0-9][A-Za-z0-9._-]*$/

/** `<base>/<tenantId>/<revision>/<stored name>`. Throws when a part could change the meaning of the URL. */
export function assetUrl(base: string, tenantId: string, revision: string, stored: string): string {
  let end = base.length
  while (end > 0 && base[end - 1] === '/') end--
  const trimmed = base.slice(0, end)
  if (!BASE.test(trimmed) || trimmed.includes('..'))
    throw new Error(`Unsafe asset base URL: ${base}`)
  for (const part of [tenantId, revision, stored])
    if (!SEGMENT.test(part)) throw new Error(`Unsafe asset URL part: ${part}`)
  return `${trimmed}/${tenantId}/${revision}/${stored}`
}
