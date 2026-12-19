import { unzipSync } from 'fflate'
import { problem } from '../messages.js'
import type { PackageFiles, Problem } from '../types.js'
import { ASSET_LIMITS } from './limits.js'

/** Folders and files a package may hold, and the file types allowed in each. */
const TOP_LEVEL = /^(manifest\.json|tokens\/|assets\/)/
const ALLOWED_EXTENSIONS = {
  'manifest.json': ['json'],
  'tokens/': ['json'],
  'assets/': ['svg', 'png', 'webp', 'ico', 'woff2'],
} as const

const TEXT_EXTENSIONS = new Set(['json', 'svg'])

/**
 * Checks the names of the files in a package, whether they came from a zip or a folder. Nothing is read:
 * only the names. Returns one problem for each name that is not allowed.
 */
export function checkPackagePaths(names: readonly string[]): Problem[] {
  const problems: Problem[] = []
  const bad = (name: string, reason: string) =>
    problems.push(problem('archive-unsafe-path', { name, reason }, { path: name }))
  const seen = new Map<string, string>()
  let files = 0
  for (const raw of names) {
    const isDir = raw.endsWith('/')
    const name = isDir ? raw.slice(0, -1) : raw
    if (name === '') continue
    if (name.startsWith('/') || /^[A-Za-z]:/.test(name)) bad(raw, 'it is an absolute path')
    else if (name.includes('\\')) bad(raw, 'it uses a backslash')
    else if (name.split('/').some((s) => s === '..' || s === '.' || s === ''))
      bad(raw, 'it has a . or .. part')
    else if (name.split('/').length > ASSET_LIMITS.archive.maxPathDepth)
      bad(raw, `it is nested more than ${ASSET_LIMITS.archive.maxPathDepth} folders deep`)
    else if (!TOP_LEVEL.test(name + (isDir ? '/' : '')))
      bad(raw, 'only manifest.json, tokens/ and assets/ are allowed')
    else if (!isDir) {
      const ext = /\.([A-Za-z0-9]+)$/.exec(name)?.[1]?.toLowerCase() ?? ''
      const area =
        name === 'manifest.json'
          ? 'manifest.json'
          : name.startsWith('tokens/')
            ? 'tokens/'
            : 'assets/'
      if (!(ALLOWED_EXTENSIONS[area] as readonly string[]).includes(ext))
        bad(raw, `a .${ext || 'unknown'} file is not allowed here`)
    }
    const lower = name.toLowerCase()
    const earlier = seen.get(lower)
    if (earlier !== undefined && earlier !== name)
      bad(raw, `it differs from ${earlier} only by capital letters`)
    else if (earlier === name) bad(raw, 'it appears twice')
    seen.set(lower, name)
    if (!isDir) files++
  }
  if (files > ASSET_LIMITS.archive.maxFiles)
    problems.push(
      problem('archive-too-large', {
        reason: `it has ${files} files, and the limit is ${ASSET_LIMITS.archive.maxFiles}`,
      }),
    )
  return problems
}

interface Entry {
  name: string
  compressed: number
  size: number
  crc: number
  method: number
  flags: number
  symlink: boolean
}

const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc32 = (b: Uint8Array) => {
  let c = 0xffffffff
  for (const x of b) c = (CRC_TABLE[(c ^ x) & 255] as number) ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

const u16 = (b: Uint8Array, i: number) => (b[i] as number) | ((b[i + 1] as number) << 8)
const u32 = (b: Uint8Array, i: number) =>
  ((b[i] as number) |
    ((b[i + 1] as number) << 8) |
    ((b[i + 2] as number) << 16) |
    ((b[i + 3] as number) << 24)) >>>
  0

/** Reads the directory at the end of a zip file, without unpacking anything. Undefined when it is not a zip. */
function readDirectory(bytes: Uint8Array): Entry[] | 'zip64' | undefined {
  let eocd = -1
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i--)
    if (u32(bytes, i) === 0x06054b50) {
      eocd = i
      break
    }
  if (eocd < 0) return undefined
  const count = u16(bytes, eocd + 10)
  const offset = u32(bytes, eocd + 16)
  if (count === 0xffff || offset === 0xffffffff) return 'zip64'
  const entries: Entry[] = []
  let at = offset
  for (let i = 0; i < count; i++) {
    if (at + 46 > bytes.length || u32(bytes, at) !== 0x02014b50) return undefined
    const nameLength = u16(bytes, at + 28)
    const extra = u16(bytes, at + 30)
    const comment = u16(bytes, at + 32)
    const unix = (bytes[at + 5] as number) === 3
    const mode = u32(bytes, at + 38) >>> 16
    entries.push({
      name: new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength)),
      compressed: u32(bytes, at + 20),
      size: u32(bytes, at + 24),
      crc: u32(bytes, at + 16),
      method: u16(bytes, at + 10),
      flags: u16(bytes, at + 8),
      symlink: unix && (mode & 0xf000) === 0xa000,
    })
    at += 46 + nameLength + extra + comment
  }
  return entries
}

export interface ArchiveResult {
  ok: boolean
  /** Text files as strings, images and fonts as bytes. Empty when the archive was refused. */
  files: PackageFiles
  problems: Problem[]
}

/**
 * Opens a zip package. Everything that can be judged from the directory is judged first (names, number of
 * files, sizes, the ratio of unpacked to packed size, links, encryption), so a zip bomb is refused before a
 * single byte is expanded. Files are then unpacked into buffers of the size the directory declared, and the
 * result must match.
 */
export function checkArchive(bytes: Uint8Array): ArchiveResult {
  const refuse = (problems: Problem[]): ArchiveResult => ({ ok: false, files: {}, problems })
  const L = ASSET_LIMITS.archive
  if (bytes.length > L.maxCompressedBytes)
    return refuse([
      problem('archive-too-large', {
        reason: `it is larger than ${L.maxCompressedBytes / 1024 / 1024} MB`,
      }),
    ])
  const directory = readDirectory(bytes)
  if (!directory)
    return refuse([
      problem('archive-unsafe-path', { name: 'archive', reason: 'it is not a readable zip file' }),
    ])
  if (directory === 'zip64')
    return refuse([problem('archive-too-large', { reason: 'ZIP64 archives are not accepted' })])

  const problems = checkPackagePaths(directory.map((e) => e.name))
  for (const e of directory) {
    if (e.symlink)
      problems.push(
        problem('archive-unsafe-path', { name: e.name, reason: 'it is a link' }, { path: e.name }),
      )
    if (e.flags & 1)
      problems.push(
        problem(
          'archive-unsafe-path',
          { name: e.name, reason: 'it is encrypted' },
          { path: e.name },
        ),
      )
    if (e.method !== 0 && e.method !== 8)
      problems.push(
        problem(
          'archive-unsafe-path',
          { name: e.name, reason: 'it uses a compression method that is not accepted' },
          { path: e.name },
        ),
      )
  }
  const expanded = directory.reduce((n, e) => n + e.size, 0)
  if (expanded > L.maxExpandedBytes)
    problems.push(
      problem('archive-too-large', {
        reason: `it unpacks to more than ${L.maxExpandedBytes / 1024 / 1024} MB`,
      }),
    )
  else if (expanded / Math.max(bytes.length, 1) > L.maxRatio)
    problems.push(
      problem('archive-ratio', {
        ratio: Math.round(expanded / Math.max(bytes.length, 1)),
        max: L.maxRatio,
      }),
    )
  if (problems.length) return refuse(problems)

  let unpacked: Record<string, Uint8Array>
  try {
    unpacked = unzipSync(bytes, { filter: (f) => !f.name.endsWith('/') })
  } catch {
    return refuse([
      problem('archive-unsafe-path', { name: 'archive', reason: 'it could not be unpacked' }),
    ])
  }
  const files: PackageFiles = {}
  for (const e of directory) {
    if (e.name.endsWith('/')) continue
    const data = unpacked[e.name]
    if (!data || data.length !== e.size || crc32(data) !== e.crc)
      return refuse([
        problem('archive-ratio', { ratio: 'a larger', max: L.maxRatio }, { path: e.name }),
      ])
    const ext = /\.([A-Za-z0-9]+)$/.exec(e.name)?.[1]?.toLowerCase() ?? ''
    files[e.name] = TEXT_EXTENSIONS.has(ext) ? new TextDecoder().decode(data) : data
  }
  return { ok: true, files, problems: [] }
}
