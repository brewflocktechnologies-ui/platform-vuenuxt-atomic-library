import { problem } from '../messages.js'
import type { Problem } from '../types.js'
import { ASSET_LIMITS } from './limits.js'

export type ImageKind = 'image/svg+xml' | 'image/png' | 'image/webp' | 'image/x-icon'

/** What a file is, from its first bytes. The file name and the declared type are never trusted. */
export function sniffImage(bytes: Uint8Array): ImageKind | undefined {
  const at = (i: number, ...v: number[]) => v.every((b, k) => bytes[i + k] === b)
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'image/png'
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return 'image/webp'
  if (at(0, 0x00, 0x00, 0x01, 0x00)) return 'image/x-icon'
  const head = new TextDecoder()
    .decode(bytes.subarray(0, 1024))
    .replace(/^\uFEFF/, '')
    .trimStart()
  if (startsAsSvg(head)) return 'image/svg+xml'
  return undefined
}

/** An optional XML declaration and comments, then `<svg`. A scan, not a pattern, so no input can make it slow. */
function startsAsSvg(text: string): boolean {
  let i = 0
  const skipSpace = () => {
    while (i < text.length && /\s/.test(text[i]!)) i++
  }
  if (text.slice(0, 5).toLowerCase() === '<?xml') {
    const end = text.indexOf('?>', 5)
    if (end < 0) return false
    i = end + 2
    skipSpace()
  }
  while (text.startsWith('<!--', i)) {
    const end = text.indexOf('-->', i + 4)
    if (end < 0) return false
    i = end + 3
    skipSpace()
  }
  return /^<svg[\s>/]/i.test(text.slice(i, i + 5))
}

/** The type a file name says it is. Used only to compare with what the bytes say. */
export function declaredType(path: string): ImageKind | undefined {
  const ext = /\.([a-z0-9]+)$/i.exec(path)?.[1]?.toLowerCase()
  return (
    { svg: 'image/svg+xml', png: 'image/png', webp: 'image/webp', ico: 'image/x-icon' } as const
  )[ext as 'svg'] as ImageKind | undefined
}

export interface RasterResult {
  /** The file with its metadata removed. Empty when refused. */
  bytes: Uint8Array
  width?: number
  height?: number
  problems: Problem[]
}

const u32 = (b: Uint8Array, i: number) =>
  (((b[i] as number) << 24) |
    ((b[i + 1] as number) << 16) |
    ((b[i + 2] as number) << 8) |
    (b[i + 3] as number)) >>>
  0
const u32le = (b: Uint8Array, i: number) =>
  ((b[i] as number) |
    ((b[i + 1] as number) << 8) |
    ((b[i + 2] as number) << 16) |
    ((b[i + 3] as number) << 24)) >>>
  0
const u16le = (b: Uint8Array, i: number) => (b[i] as number) | ((b[i + 1] as number) << 8)
const ascii = (b: Uint8Array, i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n))

const bad = (path: string | undefined, reason: string): RasterResult => ({
  bytes: new Uint8Array(),
  problems: [problem('image-type-mismatch', { reason }, { path })],
})

const concat = (parts: Uint8Array[]): Uint8Array => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}

const within = (w: number, h: number) =>
  w >= 1 && h >= 1 && w <= ASSET_LIMITS.raster.maxSidePx && h <= ASSET_LIMITS.raster.maxSidePx

/** PNG chunks that carry the picture. Everything else (text, EXIF, colour profiles, time) is metadata and is dropped. */
const PNG_KEEP = new Set(['IHDR', 'PLTE', 'tRNS', 'IDAT', 'IEND'])

export function cleanPng(bytes: Uint8Array, path?: string): RasterResult {
  const parts: Uint8Array[] = [bytes.subarray(0, 8)]
  let at = 8
  let width = 0
  let height = 0
  let sawEnd = false
  let first = true
  while (at + 12 <= bytes.length) {
    const len = u32(bytes, at)
    const type = ascii(bytes, at + 4, 4)
    const end = at + 12 + len
    if (len > 0x7fffffff || end > bytes.length) return bad(path, 'the PNG file is damaged')
    if (first && (type !== 'IHDR' || len !== 13)) return bad(path, 'the PNG file has no header')
    if (type === 'IHDR') {
      width = u32(bytes, at + 8)
      height = u32(bytes, at + 12)
    }
    first = false
    if (PNG_KEEP.has(type)) parts.push(bytes.subarray(at, end))
    at = end
    if (type === 'IEND') {
      sawEnd = true
      break
    }
  }
  if (!sawEnd) return bad(path, 'the PNG file is damaged')
  if (!within(width, height))
    return bad(
      path,
      `the image must be between 1 and ${ASSET_LIMITS.raster.maxSidePx} pixels on each side`,
    )
  return { bytes: concat(parts), width, height, problems: [] }
}

export function cleanWebp(bytes: Uint8Array, path?: string): RasterResult {
  if (bytes.length < 20 || u32le(bytes, 4) + 8 > bytes.length)
    return bad(path, 'the WebP file is damaged')
  const kept: Uint8Array[] = []
  let at = 12
  let width = 0
  let height = 0
  while (at + 8 <= bytes.length) {
    const type = ascii(bytes, at, 4)
    const len = u32le(bytes, at + 4)
    const padded = len + (len & 1)
    const end = at + 8 + padded
    if (end > bytes.length) return bad(path, 'the WebP file is damaged')
    const data = bytes.subarray(at + 8, at + 8 + len)
    if (type === 'VP8X') {
      width = 1 + (data[4] as number) + ((data[5] as number) << 8) + ((data[6] as number) << 16)
      height = 1 + (data[7] as number) + ((data[8] as number) << 8) + ((data[9] as number) << 16)
      const flags = new Uint8Array(bytes.subarray(at, end))
      flags[8] = (flags[8] as number) & ~(0x20 | 0x08 | 0x04) // colour profile, EXIF and XMP are gone
      kept.push(flags)
    } else if (type === 'VP8 ') {
      width = u16le(data, 6) & 0x3fff
      height = u16le(data, 8) & 0x3fff
      kept.push(bytes.subarray(at, end))
    } else if (type === 'VP8L') {
      const bits = u32le(data, 1)
      width = (bits & 0x3fff) + 1
      height = ((bits >>> 14) & 0x3fff) + 1
      kept.push(bytes.subarray(at, end))
    } else if (type === 'ALPH' || type === 'ANIM' || type === 'ANMF')
      kept.push(bytes.subarray(at, end))
    // EXIF, XMP and ICCP chunks, and anything unknown, are dropped.
    at = end
  }
  if (!within(width, height))
    return bad(
      path,
      `the image must be between 1 and ${ASSET_LIMITS.raster.maxSidePx} pixels on each side`,
    )
  const body = concat(kept)
  const head = new Uint8Array(12)
  head.set([0x52, 0x49, 0x46, 0x46], 0)
  new DataView(head.buffer).setUint32(4, body.length + 4, true)
  head.set([0x57, 0x45, 0x42, 0x50], 8)
  return { bytes: concat([head, body]), width, height, problems: [] }
}

export function checkIco(bytes: Uint8Array, path?: string): RasterResult {
  const count = u16le(bytes, 4)
  if (count < 1 || count > 16 || bytes.length < 6 + count * 16)
    return bad(path, 'the icon file is damaged')
  for (let i = 0; i < count; i++) {
    const size = u32le(bytes, 6 + i * 16 + 8)
    const offset = u32le(bytes, 6 + i * 16 + 12)
    if (offset + size > bytes.length) return bad(path, 'the icon file is damaged')
  }
  return { bytes, problems: [] }
}

/** Cleans a PNG, WebP or ICO file. The caller has already checked the type against the slot. */
export function cleanRaster(bytes: Uint8Array, kind: ImageKind, path?: string): RasterResult {
  if (kind === 'image/png') return cleanPng(bytes, path)
  if (kind === 'image/webp') return cleanWebp(bytes, path)
  return checkIco(bytes, path)
}
