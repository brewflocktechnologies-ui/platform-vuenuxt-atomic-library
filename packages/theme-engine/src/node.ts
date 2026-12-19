import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import type { PackageFiles } from './types.js'

/**
 * Reads a tenant package from a folder: `manifest.json` and every `.json` file under `tokens/`.
 * This is the only part of the engine that touches the file system.
 */
export function readPackageDir(dir: string): PackageFiles {
  const files: PackageFiles = {}
  const add = (full: string) => {
    files[relative(dir, full).split(sep).join('/')] = readFileSync(full, 'utf8')
  }
  const walk = (folder: string) => {
    for (const entry of readdirSync(folder).sort()) {
      const full = join(folder, entry)
      if (statSync(full).isDirectory()) walk(full)
      else if (entry.endsWith('.json')) add(full)
    }
  }
  try {
    add(join(dir, 'manifest.json'))
  } catch {
    // A missing manifest is reported by the parser.
  }
  try {
    walk(join(dir, 'tokens'))
  } catch {
    // No tokens folder: a theme with no tokens is valid.
  }
  return files
}
