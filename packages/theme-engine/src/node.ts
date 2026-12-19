import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { create } from 'fontkit'
import type { FontInfo, FontReader } from './assets/font.js'
import type { PackageFiles } from './types.js'

const TEXT = /\.(json|svg)$/i

/**
 * Reads a tenant package from a folder: `manifest.json`, the files under `tokens/` and the files under `assets/`.
 * JSON and SVG are read as text, everything else as bytes. Names are checked later, in `validate`, in the same way as
 * for a zip. This is the only part of the engine that touches the file system.
 */
export function readPackageDir(dir: string): PackageFiles {
  const files: PackageFiles = {}
  const walk = (folder: string) => {
    for (const entry of readdirSync(folder).sort()) {
      const full = join(folder, entry)
      if (statSync(full).isDirectory()) walk(full)
      else
        files[relative(dir, full).split(sep).join('/')] = TEXT.test(entry)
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
