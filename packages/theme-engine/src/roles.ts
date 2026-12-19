import matrix from './roles.json' with { type: 'json' }
import type { LifecycleState } from './contract.js'

export const ROLES = matrix.roles as readonly Role[]
export type Role = 'submitter' | 'mapper' | 'approver' | 'publisher' | 'rollbacker' | 'auditor'

export type Command = 'put' | 'publish' | 'rollback' | 'check' | 'read-audit'
export const COMMANDS = Object.keys(matrix.commands) as Command[]

/** What a role is asking to do: move a theme into a state, or run a command. */
export type Action = { transition: LifecycleState } | { command: Command }

export const isRole = (value: string): value is Role => (ROLES as readonly string[]).includes(value)

const transitions = matrix.transitions as Partial<Record<LifecycleState, readonly Role[]>>
const commands = matrix.commands as Record<Command, readonly Role[]>

/** The roles allowed to do an action. Empty when nobody may (a state with no way in, such as `draft`). */
export function rolesFor(action: Action): readonly Role[] {
  return 'transition' in action
    ? (transitions[action.transition] ?? [])
    : (commands[action.command] ?? [])
}

/** True when the role may do the action. An unknown role or action is never allowed. */
export function authorize(role: string, action: Action): boolean {
  return isRole(role) && rolesFor(action).includes(role)
}

/** Pairs of duties that one person may not both do on one revision when the tenant is high risk. */
export const SEPARATED_DUTIES = matrix.highRisk.separate as unknown as ReadonlyArray<
  readonly [string, string]
>
