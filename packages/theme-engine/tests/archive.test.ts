import { zipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { checkArchive, checkPackagePaths } from '../src/assets/archive'
import { ASSET_LIMITS } from '../src/assets/limits'
import { checkIconManifest, collectionOf } from '../src/assets/icons'

const text = (s: string) => new TextEncoder().encode(s)
const manifest = text('{"schema":"theme-package/1"}')
const zip = (
  entries: Record<
    string,
    Uint8Array | [Uint8Array, { attrs?: number; os?: number; level?: number }]
  >,
) => zipSync(entries as never)
const codes = (r: { problems: Array<{ code: string }> }) => [
  ...new Set(r.problems.map((p) => p.code)),
]

describe('checkArchive', () => {
  it('unpacks a good package: text as text, bytes as bytes', () => {
    const r = checkArchive(
      zip({
        'manifest.json': manifest,
        'tokens/base.tokens.json': text('{}'),
        'assets/logo.svg': text('<svg/>'),
        'assets/f.woff2': new Uint8Array([1, 2, 3]),
      }),
    )
    expect(r.ok).toBe(true)
    expect(r.files['manifest.json']).toBe('{"schema":"theme-package/1"}')
    expect(r.files['assets/logo.svg']).toBe('<svg/>')
    expect(r.files['assets/f.woff2']).toEqual(new Uint8Array([1, 2, 3]))
  })

  it('refuses a zip bomb from the directory, in well under a second, without unpacking', () => {
    const bomb = zip({
      'manifest.json': manifest,
      'assets/zeros.svg': [new Uint8Array(8 * 1024 * 1024), { level: 1 }],
    })
    expect(bomb.length).toBeLessThan(200 * 1024)
    const start = performance.now()
    const r = checkArchive(bomb)
    expect(performance.now() - start).toBeLessThan(1000)
    expect(r.ok).toBe(false)
    expect(codes(r)).toEqual(['archive-ratio'])
    expect(r.files).toEqual({})
  })

  it('refuses an archive whose directory says it unpacks to more than the limit', () => {
    // A tiny real zip whose directory is changed to declare 61 MB, so no large buffer is ever built.
    const base = zip({ 'manifest.json': manifest })
    const cd = base.findIndex(
      (_, i) => base[i] === 0x50 && base[i + 1] === 0x4b && base[i + 2] === 1 && base[i + 3] === 2,
    )
    new DataView(base.buffer).setUint32(cd + 24, ASSET_LIMITS.archive.maxExpandedBytes + 1, true)
    expect(codes(checkArchive(base))).toContain('archive-too-large')
  })

  it('refuses a zip that is larger than the limit, and one that is not a zip', () => {
    expect(
      codes(checkArchive(new Uint8Array(ASSET_LIMITS.archive.maxCompressedBytes + 1))),
    ).toEqual(['archive-too-large'])
    expect(codes(checkArchive(text('not a zip file at all')))).toEqual(['archive-unsafe-path'])
  })

  it('refuses names that go outside the package', () => {
    for (const name of [
      '../evil.json',
      'tokens/../../evil.json',
      '/etc/passwd',
      'C:/x.json',
      'tokens\\x.json',
      './manifest.json',
    ])
      expect(codes(checkArchive(zip({ 'manifest.json': manifest, [name]: text('{}') })))).toEqual([
        'archive-unsafe-path',
      ])
  })

  it('refuses a link', () => {
    const r = checkArchive(
      zip({
        'manifest.json': manifest,
        'assets/link.svg': [text('/etc/passwd'), { attrs: (0o120777 << 16) >>> 0, os: 3 }],
      }),
    )
    expect(r.problems[0]?.message).toContain('it is a link')
  })

  it('refuses names that differ only by case, and files it does not expect', () => {
    expect(
      codes(
        checkArchive(
          zip({
            'manifest.json': manifest,
            'assets/Logo.svg': text('<svg/>'),
            'assets/logo.svg': text('<svg/>'),
          }),
        ),
      ),
    ).toEqual(['archive-unsafe-path'])
    for (const name of [
      'assets/run.sh',
      'assets/setup.exe',
      'tokens/x.js',
      'assets/page.html',
      'extra/x.json',
      'tokens/noextension',
      'manifest.yaml',
    ])
      expect(codes(checkArchive(zip({ 'manifest.json': manifest, [name]: text('x') })))).toEqual([
        'archive-unsafe-path',
      ])
  })

  it('refuses a package with too many files, or paths nested too deep', () => {
    const many: Record<string, Uint8Array> = { 'manifest.json': manifest }
    for (let i = 0; i <= ASSET_LIMITS.archive.maxFiles; i++) many[`tokens/t${i}.json`] = text('{}')
    expect(codes(checkArchive(zip(many)))).toEqual(['archive-too-large'])
    expect(
      codes(
        checkArchive(zip({ 'manifest.json': manifest, 'assets/a/b/c/d/e/f.svg': text('<svg/>') })),
      ),
    ).toEqual(['archive-unsafe-path'])
  })

  it('refuses an encrypted entry and a method it does not accept', () => {
    const base = zip({ 'manifest.json': text('{}') })
    const encrypted = new Uint8Array(base)
    const cd = encrypted.findIndex(
      (_, i) =>
        encrypted[i] === 0x50 &&
        encrypted[i + 1] === 0x4b &&
        encrypted[i + 2] === 1 &&
        encrypted[i + 3] === 2,
    )
    encrypted[cd + 8] = (encrypted[cd + 8] as number) | 1
    expect(checkArchive(encrypted).problems[0]?.message).toContain('encrypted')
    const odd = new Uint8Array(base)
    odd[cd + 10] = 14
    expect(checkArchive(odd).problems.some((p) => p.message.includes('compression method'))).toBe(
      true,
    )
  })

  it('refuses ZIP64 archives', () => {
    const zip64 = new Uint8Array(zip({ 'manifest.json': text('{}') }))
    const eocd = zip64.length - 22
    zip64.set([0xff, 0xff, 0xff, 0xff], eocd + 16)
    expect(codes(checkArchive(zip64))).toEqual(['archive-too-large'])
  })

  it('refuses an entry whose real size is not what the directory says', () => {
    const base = new Uint8Array(zip({ 'manifest.json': manifest }))
    const cd = base.findIndex(
      (_, i) => base[i] === 0x50 && base[i + 1] === 0x4b && base[i + 2] === 1 && base[i + 3] === 2,
    )
    const lying = new Uint8Array(base)
    new DataView(lying.buffer).setUint32(cd + 24, 5, true)
    const r = checkArchive(lying)
    expect(r.ok).toBe(false)
  })
})

describe('checkPackagePaths', () => {
  it('allows the three places and nothing else, and ignores directory entries', () => {
    expect(
      checkPackagePaths([
        'manifest.json',
        'tokens/',
        'tokens/base.tokens.json',
        'assets/',
        'assets/a.png',
      ]),
    ).toEqual([])
    expect(checkPackagePaths(['tokens/a.json', 'tokens/a.json'])[0]?.message).toContain('twice')
  })
})

describe('icons', () => {
  it('knows the collection of an id', () => {
    expect(collectionOf('i-lucide-inbox')).toBe('lucide')
    expect(collectionOf('i-lucide-')).toBeUndefined()
    expect(collectionOf('i-other-star')).toBeUndefined()
    expect(collectionOf('lucide-inbox')).toBeUndefined()
  })

  it('accepts a known slot and collection, and reports which ids the build needs', () => {
    const r = checkIconManifest([
      { slot: 'brand', id: 'i-lucide-landmark' },
      { slot: 'inbox', id: 'i-lucide-landmark' },
    ])
    expect(r.problems).toEqual([])
    expect(r.used).toEqual(['i-lucide-landmark'])
    expect(r.accepted).toHaveLength(2)
  })

  it('refuses an unknown collection, an unknown slot and a slot used twice', () => {
    expect(checkIconManifest([{ slot: 'brand', id: 'i-nosuchset-star' }]).problems[0]?.code).toBe(
      'icon-collection-unknown',
    )
    expect(checkIconManifest([{ slot: 'nope', id: 'i-lucide-star' }]).problems[0]?.code).toBe(
      'icon-slot-unknown',
    )
    const twice = checkIconManifest([
      { slot: 'brand', id: 'i-lucide-star' },
      { slot: 'brand', id: 'i-lucide-moon' },
    ])
    expect(twice.problems.map((p) => p.code)).toEqual(['icon-slot-unknown'])
    expect(twice.accepted).toHaveLength(1)
    expect(checkIconManifest().used).toEqual([])
  })
})
