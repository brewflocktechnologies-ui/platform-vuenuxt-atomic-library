import { readdirSync, readFileSync } from 'node:fs'
import http from 'node:http'
import https from 'node:https'
import { join, relative, sep } from 'node:path'
import { create } from 'fontkit'
import type { FontInfo, FontReader } from './assets/font.js'
import type { PackageFiles } from './types.js'

import type { Fetcher } from './operations.js'

export { FileThemeStore } from './file-store.js'

const TEXT = /\.(json|svg)$/i

/**
 * Reads a tenant package from a folder: `manifest.json`, the files under `tokens/` and the files under `assets/`.
 * JSON and SVG are read as text, everything else as bytes. Names are checked later, in `validate`, in the same way as
 * for a zip. This is the only part of the engine that touches the file system.
 */
export function readPackageDir(dir: string): PackageFiles {
  const files: PackageFiles = {}
  const walk = (folder: string) => {
    const entries = readdirSync(folder, { withFileTypes: true }).sort((a, b) =>
      a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
    )
    for (const entry of entries) {
      const full = join(folder, entry.name)
      if (entry.isDirectory()) walk(full)
      // A link could lead out of the package folder, so only plain files are read.
      else if (entry.isFile())
        files[relative(dir, full).split(sep).join('/')] = TEXT.test(entry.name)
          ? readFileSync(full, 'utf8')
          : new Uint8Array(readFileSync(full))
    }
  }
  try {
    files['manifest.json'] = readFileSync(join(dir, 'manifest.json'), 'utf8')
  } catch {
    // A missing manifest is reported by the parser.
  }
  for (const sub of ['tokens', 'assets']) {
    try {
      walk(join(dir, sub))
    } catch {
      // No such folder: a theme with no tokens or no assets is valid.
    }
  }
  return files
}

/** Reads a font with fontkit. Node only: it is never part of a browser bundle. */
export const nodeFontReader: FontReader = (bytes): FontInfo => {
  const font = create(Buffer.from(bytes)) as unknown as {
    unitsPerEm: number
    ascent: number
    descent: number
    lineGap: number
    'OS/2'?: {
      usWeightClass?: number
      xAvgCharWidth?: number
      fsType?: { noEmbedding?: boolean; viewOnly?: boolean }
    }
    variationAxes?: { wght?: { min: number; max: number } }
  }
  const os2 = font['OS/2']
  return {
    unitsPerEm: font.unitsPerEm,
    ascent: font.ascent,
    descent: Math.abs(font.descent),
    lineGap: font.lineGap,
    xAvgCharWidth: os2?.xAvgCharWidth ?? font.unitsPerEm / 2,
    weightClass: os2?.usWeightClass ?? 400,
    weightRange: font.variationAxes?.wght
      ? { min: font.variationAxes.wght.min, max: font.variationAxes.wght.max }
      : undefined,
    embeddingRestricted: Boolean(os2?.fsType?.noEmbedding),
  }
}

/**
 * Fetches one address with Node's own HTTP client, so the `Host` header can be chosen. The app picks the tenant
 * from the host name, and a name such as `northstar.localhost` may not resolve on the machine that checks it.
 * It follows no redirect, reads at most 5 MB and gives up after 10 seconds.
 */
export const nodeFetcher: Fetcher = (url, init) =>
  new Promise((resolve, reject) => {
    const target = new URL(url)
    const client = target.protocol === 'https:' ? https : http
    const req = client.request(
      {
        protocol: target.protocol,
        hostname: target.hostname,
        port: target.port,
        path: `${target.pathname}${target.search}`,
        method: 'GET',
        headers: init?.headers,
        timeout: 10_000,
      },
      (res) => {
        const chunks: Buffer[] = []
        let size = 0
        res.on('data', (c: Buffer) => {
          size += c.length
          if (size > 5 * 1024 * 1024) req.destroy(new Error('The reply is larger than 5 MB'))
          else chunks.push(c)
        })
        res.on('end', () =>
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            body: new Uint8Array(Buffer.concat(chunks)),
          }),
        )
      },
    )
    req.on('timeout', () => req.destroy(new Error('The request took longer than 10 seconds')))
    req.on('error', reject)
    req.end()
  })
