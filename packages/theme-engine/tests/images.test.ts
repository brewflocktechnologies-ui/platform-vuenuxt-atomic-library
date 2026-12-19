import { deflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { checkAssets } from '../src/assets/check'
import {
  cleanPng,
  cleanRaster,
  cleanWebp,
  checkIco,
  declaredType,
  sniffImage,
} from '../src/assets/raster'
import { hashAsset, assetUrl } from '../src/assets/hash'
import { pack } from './helpers'
import type { ThemeManifest } from '../src/contract'

const crc = new Uint32Array(256).map((_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc32 = (b: Uint8Array) => {
  let c = 0xffffffff
  for (const x of b) c = (crc[(c ^ x) & 255] as number) ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const chunk = (type: string, data: Uint8Array) => {
  const out = new Uint8Array(12 + data.length)
  const v = new DataView(out.buffer)
  v.setUint32(0, data.length)
  out.set(new TextEncoder().encode(type), 4)
  out.set(data, 8)
  v.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)))
  return out
}
const join = (...parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}
const SIG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

export function makePng(width = 4, height = 4, extra: Uint8Array[] = []) {
  const ihdr = new Uint8Array(13)
  const v = new DataView(ihdr.buffer)
  v.setUint32(0, width)
  v.setUint32(4, height)
  ihdr.set([8, 2, 0, 0, 0], 8)
  const row = new Uint8Array(1 + Math.min(width, 8) * 3)
  const idat = deflateSync(
    Buffer.from(join(...Array.from({ length: Math.min(height, 8) }, () => row))),
  )
  return join(
    SIG,
    chunk('IHDR', ihdr),
    ...extra,
    chunk('IDAT', new Uint8Array(idat)),
    chunk('IEND', new Uint8Array()),
  )
}

const text = (s: string) => new TextEncoder().encode(s)

export function makeWebp(width = 4, height = 4, extra: Array<[string, Uint8Array]> = []) {
  const vp8l = new Uint8Array(10)
  vp8l[0] = 0x2f
  new DataView(vp8l.buffer).setUint32(1, (width - 1) | ((height - 1) << 14), true)
  const riffChunk = (type: string, data: Uint8Array) => {
    const out = new Uint8Array(8 + data.length + (data.length & 1))
    out.set(text(type), 0)
    new DataView(out.buffer).setUint32(4, data.length, true)
    out.set(data, 8)
    return out
  }
  const vp8x = new Uint8Array(10)
  vp8x[0] = 0x20 | 0x08 | 0x04
  vp8x.set(
    [
      (width - 1) & 255,
      ((width - 1) >> 8) & 255,
      0,
      (height - 1) & 255,
      ((height - 1) >> 8) & 255,
      0,
    ],
    4,
  )
  const body = join(
    riffChunk('VP8X', vp8x),
    ...extra.map(([t, d]) => riffChunk(t, d)),
    riffChunk('VP8L', vp8l),
  )
  const head = new Uint8Array(12)
  head.set(text('RIFF'), 0)
  new DataView(head.buffer).setUint32(4, body.length + 4, true)
  head.set(text('WEBP'), 8)
  return join(head, body)
}

describe('sniffing', () => {
  it('knows a file by its first bytes, not by its name', () => {
    expect(sniffImage(makePng())).toBe('image/png')
    expect(sniffImage(makeWebp())).toBe('image/webp')
    expect(sniffImage(new Uint8Array([0, 0, 1, 0, 1, 0]))).toBe('image/x-icon')
    expect(
      sniffImage(text('<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg"/>')),
    ).toBe('image/svg+xml')
    expect(sniffImage(text('﻿<!-- c --><svg/>'))).toBe('image/svg+xml')
    expect(sniffImage(text('<?XML version="1.0"?><!-- a --> <!-- b -->\n<svg/>'))).toBe(
      'image/svg+xml',
    )
    expect(sniffImage(text('<!-- never closed <svg/>'))).toBeUndefined()
    expect(sniffImage(text('<?xml version="1.0"<svg/>'))).toBeUndefined()
    // Many comments, none of them closed in time, must not make it slow.
    const started = Date.now()
    expect(sniffImage(text(`<!--${'-->'.repeat(400)}`))).toBeUndefined()
    expect(Date.now() - started).toBeLessThan(200)
    expect(sniffImage(text('<html><svg/></html>'))).toBeUndefined()
    expect(sniffImage(text('MZ executable'))).toBeUndefined()
    expect(declaredType('a/logo.PNG')).toBe('image/png')
    expect(declaredType('a/logo.gif')).toBeUndefined()
  })
})

describe('PNG', () => {
  it('drops text, EXIF and colour profiles, and keeps the picture', () => {
    const png = makePng(4, 4, [
      chunk('tEXt', text('Author\0someone@example.com')),
      chunk('eXIf', text('exif')),
      chunk('iCCP', text('icc')),
      chunk('tIME', new Uint8Array(7)),
    ])
    const r = cleanPng(png)
    expect(r.problems).toEqual([])
    expect(r).toMatchObject({ width: 4, height: 4 })
    expect(r.bytes.length).toBeLessThan(png.length)
    expect(new TextDecoder('latin1').decode(r.bytes)).not.toMatch(/someone|tEXt|eXIf|iCCP|tIME/)
    expect(cleanPng(r.bytes).bytes).toEqual(r.bytes)
  })

  it('refuses a picture that is too large or too small', () => {
    expect(cleanPng(makePng(5000, 10)).problems[0]?.code).toBe('image-type-mismatch')
    expect(cleanPng(makePng(0, 10)).problems[0]?.code).toBe('image-type-mismatch')
  })

  it('refuses a damaged file', () => {
    const png = makePng()
    expect(cleanPng(png.subarray(0, png.length - 20)).problems).toHaveLength(1)
    expect(cleanPng(join(SIG, chunk('IDAT', new Uint8Array(3)))).problems).toHaveLength(1)
    const noEnd = join(SIG, png.subarray(8, 8 + 25))
    expect(cleanPng(noEnd).problems).toHaveLength(1)
  })
})

describe('WebP', () => {
  it('removes the colour profile, EXIF and XMP, and the flags that announce them', () => {
    const webp = makeWebp(6, 5, [
      ['EXIF', text('secret location')],
      ['XMP ', text('<xmp/>')],
      ['ICCP', text('profile')],
    ])
    const r = cleanWebp(webp)
    expect(r.problems).toEqual([])
    expect(r).toMatchObject({ width: 6, height: 5 })
    const out = new TextDecoder('latin1').decode(r.bytes)
    expect(out).not.toMatch(/secret|EXIF|XMP|ICCP/)
    expect(r.bytes[20]! & (0x20 | 0x08 | 0x04)).toBe(0)
    expect(new DataView(r.bytes.buffer, r.bytes.byteOffset).getUint32(4, true)).toBe(
      r.bytes.length - 8,
    )
  })

  it('refuses a damaged file and an oversized picture', () => {
    expect(cleanWebp(makeWebp().subarray(0, 30)).problems).toHaveLength(1)
    expect(cleanWebp(makeWebp(5000, 5)).problems).toHaveLength(1)
    expect(cleanWebp(text('RIFF....WEBP')).problems).toHaveLength(1)
  })

  it('reads the size of a lossy (VP8) picture', () => {
    const data = new Uint8Array(12)
    data.set([0x9d, 0x01, 0x2a], 3)
    new DataView(data.buffer).setUint16(6, 40, true)
    new DataView(data.buffer).setUint16(8, 30, true)
    const body = join(text('VP8 '), new Uint8Array([12, 0, 0, 0]), data)
    const head = join(text('RIFF'), new Uint8Array([0, 0, 0, 0]), text('WEBP'))
    new DataView(head.buffer).setUint32(4, body.length + 4, true)
    expect(cleanWebp(join(head, body))).toMatchObject({ width: 40, height: 30 })
  })
})

describe('ICO', () => {
  it('accepts a good directory and refuses a damaged one', () => {
    const ico = new Uint8Array(6 + 16 + 4)
    ico.set([0, 0, 1, 0, 1, 0])
    new DataView(ico.buffer).setUint32(6 + 8, 4, true)
    new DataView(ico.buffer).setUint32(6 + 12, 22, true)
    expect(checkIco(ico).problems).toEqual([])
    new DataView(ico.buffer).setUint32(6 + 12, 9000, true)
    expect(checkIco(ico).problems).toHaveLength(1)
    expect(checkIco(new Uint8Array([0, 0, 1, 0, 0, 0])).problems).toHaveLength(1)
    expect(cleanRaster(ico, 'image/x-icon').problems).toHaveLength(1)
  })
})

describe('hashing', () => {
  it('names a file by its content, and changing one byte changes the name', () => {
    const a = hashAsset(text('abc'))
    expect(a.integrity).toBe('sha256-ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0=')
    expect(a.name).toBe('ba7816bf8f01cfea')
    expect(hashAsset('abc')).toEqual(a)
    expect(hashAsset(text('abd')).name).not.toBe(a.name)
  })

  it('builds a URL from a base, a tenant, a revision and a stored name, and refuses anything odd', () => {
    expect(assetUrl('/themes/', 'acme', 'abc123', 'ba7816bf8f01cfea.svg')).toBe(
      '/themes/acme/abc123/ba7816bf8f01cfea.svg',
    )
    expect(assetUrl('https://cdn.example.com/t', 'acme', 'abc123', 'x.woff2')).toBe(
      'https://cdn.example.com/t/acme/abc123/x.woff2',
    )
    for (const base of ['themes', '//evil.com/x', 'http://x.com', '/a/../b', '/a b'])
      expect(() => assetUrl(base, 'acme', 'abc', 'x.svg')).toThrow(/Unsafe/)
    for (const part of ['../x', 'a/b', '', '.hidden'])
      expect(() => assetUrl('/themes', part, 'abc', 'x.svg')).toThrow(/Unsafe/)
  })
})

describe('logos and favicons in a package', () => {
  const manifest = (assets: ThemeManifest['assets']) =>
    JSON.parse(pack({}, { assets })['manifest.json'] as string) as ThemeManifest
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><rect width="1" height="1"/></svg>'

  it('stores cleaned files under their hash and lists them', () => {
    const files = {
      'assets/logo.svg': svg,
      'assets/dark.webp': makeWebp(),
      'assets/fav.png': makePng(4, 4, [chunk('tEXt', text('x'))]),
    }
    const r = checkAssets(
      files,
      manifest({
        logo: { light: 'assets/logo.svg', dark: 'assets/dark.webp' },
        favicon: 'assets/fav.png',
      }),
    )
    expect(r.problems).toEqual([])
    expect(r.assets.map((a) => a.kind).sort()).toEqual(['favicon', 'logo', 'logo-dark'])
    for (const a of r.assets) {
      expect(a.path).toMatch(/^[0-9a-f]{16}\.(svg|png|webp)$/)
      expect(a.hash).toMatch(/^sha256-/)
      expect(r.outputs[a.path]?.length).toBe(a.bytes)
    }
  })

  it('changes the stored name when one byte changes', () => {
    const one = checkAssets(
      { 'assets/logo.svg': svg },
      manifest({ logo: { light: 'assets/logo.svg' } }),
    )
    const two = checkAssets(
      { 'assets/logo.svg': svg.replace('"1"', '"2"') },
      manifest({ logo: { light: 'assets/logo.svg' } }),
    )
    expect(one.assets[0]?.path).not.toBe(two.assets[0]?.path)
  })

  it('refuses a missing file, a file that is too large, and a type that does not match its name', () => {
    const m = manifest({ logo: { light: 'assets/logo.png' } })
    expect(checkAssets({}, m).problems[0]?.code).toBe('file-missing')
    expect(
      checkAssets({ 'assets/logo.png': new Uint8Array(600 * 1024) }, m).problems[0]?.code,
    ).toBe('file-too-large')
    expect(checkAssets({ 'assets/logo.png': svg }, m).problems[0]).toMatchObject({
      code: 'image-type-mismatch',
    })
    expect(checkAssets({ 'assets/logo.png': makeWebp() }, m).problems[0]?.code).toBe(
      'image-type-mismatch',
    )
    expect(
      checkAssets({ 'assets/logo.png': text('MZ not an image') }, m).problems[0]?.message,
    ).toContain('not an image')
  })

  it('allows an ico file for the favicon only', () => {
    const ico = new Uint8Array(26)
    ico.set([0, 0, 1, 0, 1, 0])
    new DataView(ico.buffer).setUint32(14, 4, true)
    new DataView(ico.buffer).setUint32(18, 22, true)
    expect(
      checkAssets({ 'assets/f.ico': ico }, manifest({ favicon: 'assets/f.ico' })).problems,
    ).toEqual([])
    expect(
      checkAssets({ 'assets/l.ico': ico }, manifest({ logo: { light: 'assets/l.ico' } }))
        .problems[0]?.code,
    ).toBe('image-type-mismatch')
  })

  it('does not store a logo that was refused', () => {
    const r = checkAssets(
      { 'assets/logo.svg': '<svg><script/></svg>' },
      manifest({ logo: { light: 'assets/logo.svg' } }),
    )
    expect(r.assets).toEqual([])
    expect(r.problems[0]?.code).toBe('svg-forbidden')
  })
})
