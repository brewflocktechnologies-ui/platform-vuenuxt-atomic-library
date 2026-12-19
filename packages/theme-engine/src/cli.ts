import { CONTRACT } from './contract.js'

const USAGE = `theme-engine: turn a tenant's design tokens and assets into a theme artefact

Usage:
  theme-engine --help
  theme-engine --version

Commands for validating and compiling a tenant package are added in the next release.
Contract: ${CONTRACT.package} -> ${CONTRACT.artifact} (canonical ${CONTRACT.canonical}, DTCG ${CONTRACT.dtcg})
`

/** Returns the process exit code. 0 success, 2 for a command line that cannot be understood. */
export async function main(
  args: string[],
  out: (text: string) => void = console.log,
): Promise<number> {
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    out(USAGE)
    return 0
  }
  if (args.includes('--version')) {
    out(
      `${CONTRACT.package} ${CONTRACT.artifact} canonical-${CONTRACT.canonical} dtcg-${CONTRACT.dtcg}`,
    )
    return 0
  }
  out(`Unknown command "${args[0]}".\n\n${USAGE}`)
  return 2
}
