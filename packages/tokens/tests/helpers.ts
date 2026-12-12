import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadTokens, readSourceFiles, type SourceFile, type Token } from '../build/model.ts'

export const srcDir = resolve(dirname(fileURLToPath(import.meta.url)), '../src')

/** The real token set. */
export const realTokens = (): Token[] => loadTokens(readSourceFiles(srcDir))

const color = (hex: [number, number, number]) => ({
  colorSpace: 'oklch',
  components: hex,
  alpha: 1,
})

/** A minimal valid token set, used as the base for failing fixtures. */
export function minimalFiles(): SourceFile[] {
  return [
    {
      file: 'primitives/color.json',
      json: {
        color: {
          $type: 'color',
          white: { $value: color([1, 0, 0]) },
          black: { $value: color([0, 0, 0]) },
        },
      },
    },
    {
      file: 'semantic/color.light.json',
      json: {
        color: { $type: 'color', bg: { $value: '{color.white}', $description: 'Background.' } },
      },
    },
    {
      file: 'semantic/color.dark.json',
      json: {
        color: { $type: 'color', bg: { $value: '{color.black}', $description: 'Background.' } },
      },
    },
    {
      file: 'chat/owner.json',
      json: { owner: { $type: 'color', ai: { $value: '{color.bg}', $description: 'AI owner.' } } },
    },
  ]
}

export const withFile = (files: SourceFile[], extra: SourceFile): SourceFile[] => [...files, extra]

export const replaceFile = (files: SourceFile[], file: string, json: unknown): SourceFile[] =>
  files.map((f) => (f.file === file ? { file, json } : f))
