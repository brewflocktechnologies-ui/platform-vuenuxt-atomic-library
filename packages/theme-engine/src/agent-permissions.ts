import { makeAuditEvent } from './audit.js'
import { publishTheme, type Deps, type PublishInput, type PublishResult } from './operations.js'

/**
 * What each agent may do. A table, so a reviewer can read it and a test can hold it. An agent never publishes,
 * never reads a secret, never reaches the network and never runs code. The service does, after a person approved.
 */
export const AGENT_ROLES = ['intake', 'mapping', 'report-writer', 'service'] as const
export type AgentRole = (typeof AGENT_ROLES)[number]

export const AGENT_TOOLS = [
  'read-tenant-package',
  'read-canonical-model',
  'run-validation',
  'write-suggestion-file',
  'write-report-text',
  'publish',
  'rollback',
  'set-pointer',
  'read-secrets',
  'network',
  'run-code',
] as const
export type AgentTool = (typeof AGENT_TOOLS)[number]

/** Tools no agent may ever have, whatever the table says. A test and `canCall` both hold this line. */
export const FORBIDDEN_FOR_AGENTS: readonly AgentTool[] = [
  'publish',
  'rollback',
  'set-pointer',
  'read-secrets',
  'network',
  'run-code',
]

const TABLE: Record<AgentTool, readonly AgentRole[]> = {
  'read-tenant-package': ['intake', 'mapping', 'report-writer', 'service'],
  'read-canonical-model': ['intake', 'mapping', 'report-writer', 'service'],
  'run-validation': ['mapping', 'report-writer', 'service'],
  'write-suggestion-file': ['mapping'],
  'write-report-text': ['report-writer'],
  publish: ['service'],
  rollback: ['service'],
  'set-pointer': ['service'],
  'read-secrets': [],
  network: [],
  'run-code': [],
}

export const isAgentRole = (value: string): value is AgentRole =>
  (AGENT_ROLES as readonly string[]).includes(value)

/** The roles that may call a tool. */
export const rolesForTool = (tool: AgentTool): readonly AgentRole[] => TABLE[tool] ?? []

/** True when the role may call the tool. An unknown role or tool is never allowed. */
export function canCall(role: string, tool: string): boolean {
  if (!isAgentRole(role) || !(AGENT_TOOLS as readonly string[]).includes(tool)) return false
  if (role !== 'service' && (FORBIDDEN_FOR_AGENTS as readonly string[]).includes(tool)) return false
  return TABLE[tool as AgentTool].includes(role)
}

export interface ToolCall {
  role: string
  tool: string
}

/**
 * A gateway every tool call of an agent goes through. It refuses what the table does not allow and keeps a list
 * of every attempt, allowed or not, so a test (or the service's log) can see what an agent tried.
 */
export function toolGateway(role: string) {
  const attempts: Array<ToolCall & { allowed: boolean }> = []
  return {
    attempts,
    call<T>(tool: string, run: () => T): T {
      const allowed = canCall(role, tool)
      attempts.push({ role, tool, allowed })
      if (!allowed) throw new ToolDenied(role, tool)
      return run()
    },
    denied: () => attempts.filter((a) => !a.allowed),
  }
}

export class ToolDenied extends Error {
  constructor(
    readonly role: string,
    readonly tool: string,
  ) {
    super(`The role "${role}" may not use the tool "${tool}".`)
    this.name = 'ToolDenied'
  }
}

/** What a person decided about one exact revision. */
export interface ApprovalRecord {
  /** The id of the person. */
  by: string
  /** The artefact revision they approved. */
  revision: string
}

/**
 * The only way the service publishes after a model has been involved: it needs the record of a person's approval
 * of this exact revision. Without it, or for another revision, nothing is called and nothing is written.
 */
export async function publishWithApproval(
  deps: Deps,
  approval: ApprovalRecord | undefined,
  input: Omit<PublishInput, 'approvedBy'>,
): Promise<PublishResult> {
  if (!approval || !approval.by || approval.revision !== input.revision) {
    await deps.store
      .appendAudit(
        input.tenantId,
        makeAuditEvent({
          tenantId: input.tenantId,
          salt: deps.salt,
          revision: input.revision,
          action: 'publish',
          actor: input.actor,
          result: 'refused',
          reason: 'not-approved',
          now: deps.now?.(),
        }),
      )
      .catch(() => undefined)
    return {
      ok: false,
      code: 'not-approved',
      message: 'A publish needs a record of a person approving this exact revision.',
    }
  }
  return publishTheme(deps, { ...input, approvedBy: approval.by })
}
