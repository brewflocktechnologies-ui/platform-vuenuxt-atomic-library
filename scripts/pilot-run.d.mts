export interface PilotStage {
  stage: string
  who: string
  command: string
  code: number
  out: string
  ms: number
  ok: boolean
}
export interface PilotResult {
  ok: boolean
  tenant: string
  stages: PilotStage[]
  revisions: { first: string; pilot: string }
  audit: string
  pointer: { revision: string }
}
export function runPilot(options?: {
  dir?: string
  say?: (line: string) => void
}): Promise<PilotResult>
export function render(result: PilotResult): string
