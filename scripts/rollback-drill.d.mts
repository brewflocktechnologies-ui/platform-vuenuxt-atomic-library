export const TARGET_MS: number
export interface DrillStep {
  label: string
  command: string
  code: number
  out: string
  ms: number
  ok: boolean
}
export interface DrillResult {
  ok: boolean
  steps: DrillStep[]
  decisionToHealthyMs: number
  audit: string
  revisions: { a: string; b: string }
  font: string
  pointer: { revision: string }
}
export function runDrill(options?: { say?: (line: string) => void }): Promise<DrillResult>
export function render(result: DrillResult, date: string): string
export function run(args: string[]): Promise<{ code: number; out: string; ms: number }>
export function startApp(store: string): Promise<{ port: number; stop: () => void }>
