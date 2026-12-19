// The state of one review, as plain functions. The screen only draws it, so the rules are tested without a browser.

export type Decision = 'pending' | 'approved' | 'rejected'

export interface ReviewItem {
  id: string
  sourceToken: string
  canonicalTarget: string
  /** From 0 to 1. */
  confidence: number
  reason: string
  evidence: { file: string; path: string; line?: number }
  /** What the suggestion proposes, for display. */
  value: string
  /** Under the confidence threshold: a person decides it on its own. */
  needsPerson: boolean
  decision: Decision
}

export interface ReviewState {
  items: ReviewItem[]
  /** Checks that failed in the deterministic report. Approval is impossible while any failed. */
  failedChecks: number
  outcome?: 'approved' | 'changes' | 'rejected'
}

export const createReview = (items: ReviewItem[], failedChecks: number): ReviewState => ({
  items: items.map((i) => ({ ...i, decision: 'pending' })),
  failedChecks,
})

/** Records the decision on one suggestion. Deciding again replaces the earlier decision. */
export function decide(state: ReviewState, id: string, decision: Decision): ReviewState {
  return {
    ...state,
    outcome: undefined,
    items: state.items.map((i) => (i.id === id ? { ...i, decision } : i)),
  }
}

/** Suggestions that can be approved together: confident, and not decided yet. */
export const bulkTargets = (state: ReviewState): ReviewItem[] =>
  state.items.filter((i) => !i.needsPerson && i.decision === 'pending')

/** Approves every confident suggestion that is not decided. A suggestion that needs a person is never touched. */
export function approveConfident(state: ReviewState): { state: ReviewState; count: number } {
  const ids = new Set(bulkTargets(state).map((i) => i.id))
  return {
    count: ids.size,
    state: {
      ...state,
      outcome: undefined,
      items: state.items.map((i) => (ids.has(i.id) ? { ...i, decision: 'approved' } : i)),
    },
  }
}

export const undecided = (state: ReviewState): number =>
  state.items.filter((i) => i.decision === 'pending').length

export type Block = 'report' | 'undecided'

/** Why the candidate cannot be approved yet. Empty when it can. The report comes first. */
export function blockers(state: ReviewState): Block[] {
  const out: Block[] = []
  if (state.failedChecks > 0) out.push('report')
  if (undecided(state) > 0) out.push('undecided')
  return out
}

/**
 * Records the decision on the candidate. Approval needs a passing report and a decision on every suggestion.
 * Asking for changes or rejecting is always possible.
 */
export function conclude(
  state: ReviewState,
  outcome: NonNullable<ReviewState['outcome']>,
): ReviewState {
  if (outcome === 'approved' && blockers(state).length > 0) return state
  return { ...state, outcome }
}

/** The suggestions that were approved: what would go into the patch. */
export const approved = (state: ReviewState): ReviewItem[] =>
  state.items.filter((i) => i.decision === 'approved')
