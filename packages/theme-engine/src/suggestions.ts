import Ajv2020 from 'ajv/dist/2020.js'
import { refPath } from '@brewflocktechnologies-ui/ui-tokens/dtcg'
import { DENSITIES, type Stage } from './contract.js'
import { mappingSuggestionSchema, canonicalRequired } from './generated/schemas.js'
import { problem } from './messages.js'
import { SHADES } from './palette.js'
import { valueProblem } from './parse.js'
import type { ParsedTheme, Problem } from './types.js'

/**
 * What a mapping agent returns, and the checker that decides whether to look at it. A model's answer is never an
 * authorisation: this code accepts or discards it, deterministically, and a person decides what is applied.
 */
export interface Evidence {
  file: string
  path: string
  line?: number
}

export interface Suggestion {
  sourceToken: string
  canonicalTarget: string
  confidence: number
  reason: string
  evidence: Evidence[]
  proposedValue: unknown
}

export interface SuggestionPolicy {
  /** What this tenant may change (decision D5). */
  stage: Stage
  /** Below this a suggestion is marked "needs a person". Defaults to `DEFAULT_MIN_CONFIDENCE`. */
  minConfidence?: number
  /** More text a model must not copy, such as design tool comments. Token descriptions and extensions are read from the package. */
  untrusted?: readonly string[]
}

export const DEFAULT_MIN_CONFIDENCE = 0.6

/** An untrusted text shorter than this may appear in a reason by chance (a word such as "primary"). */
const COPY_MIN_CHARS = 12

/**
 * A reason may not repeat this many characters in a row from a text of the tenant. Texts shorter than the window
 * are compared whole. A model that copies only part of an instruction is caught as well.
 */
const COPY_WINDOW = 16

/** True when `said` holds a run of `COPY_WINDOW` characters (or a whole short text) from any untrusted text. */
export function copiesAny(said: string, untrusted: readonly string[]): boolean {
  const grams = new Set<string>()
  for (let i = 0; i + COPY_WINDOW <= said.length; i++) grams.add(said.slice(i, i + COPY_WINDOW))
  for (const t of untrusted) {
    if (t.length <= COPY_WINDOW) {
      if (said.includes(t)) return true
      continue
    }
    for (let i = 0; i + COPY_WINDOW <= t.length; i++)
      if (grams.has(t.slice(i, i + COPY_WINDOW))) return true
  }
  return false
}

export interface CheckedSuggestion extends Suggestion {
  /** Under the confidence threshold: it can be reviewed, never approved in bulk. */
  needsPerson: boolean
}

export interface SuggestionConflict {
  target: string
  suggestions: CheckedSuggestion[]
}

export interface SuggestionCheck {
  /** False when the whole output was discarded. */
  ok: boolean
  problems: Problem[]
  /** Clear to show a person: confident and the only suggestion for its target. */
  accepted: CheckedSuggestion[]
  /** Under the threshold, and the only suggestion for its target. */
  needsPerson: CheckedSuggestion[]
  /** Targets with more than one suggestion. The checker never picks one. */
  conflicts: SuggestionConflict[]
}

const empty = (problems: Problem[]): SuggestionCheck => ({
  ok: false,
  problems,
  accepted: [],
  needsPerson: [],
  conflicts: [],
})

type Kind = 'scale' | 'color' | 'dimension' | 'fontFamily' | 'enum'

export interface Target {
  kind: Kind
  stage: Stage
  /** The scale this shade belongs to, for a shade target. */
  shadeOf?: string
}

const TARGETS: ReadonlyMap<string, Target> = (() => {
  const map = new Map<string, Target>()
  for (const e of canonicalRequired.paths) {
    map.set(e.path, { kind: e.kind as Kind, stage: e.stage as Stage })
    if (e.kind === 'scale')
      for (const s of SHADES)
        map.set(`${e.path}.${s}`, { kind: 'color', stage: e.stage as Stage, shadeOf: e.path })
  }
  return map
})()

/** What a canonical path holds, and the first stage that may change it. Undefined for a path that is not in the model. */
export const targetInfo = (path: string): Target | undefined => TARGETS.get(path)

/** Every canonical path an agent may name, shades of the scales included. */
export const canonicalTargets = (): string[] => [...TARGETS.keys()]

let validator: ReturnType<Ajv2020['compile']> | undefined
const shapeValidator = () =>
  (validator ??= new Ajv2020({ strict: true, allErrors: true }).compile(
    mappingSuggestionSchema as object,
  ))

/** A reason is plain English: letters, digits and a few marks. No markup, braces, quotes, URLs or control characters. */
const PLAIN_REASON = /^[A-Za-z0-9 .,:;'()%/+_-]+$/

const HEX_COLOR = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i
const FONT_NAME = /^[A-Za-z0-9][A-Za-z0-9 -]{0,63}$/

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/** Lower case, one space between words, compatibility forms folded (full width letters and the like). */
export const squash = (text: string): string =>
  text
    .normalize('NFKC')
    .replace(/[\p{Cf}\p{Cc}]/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()

/** The strings of the package that a person outside the platform wrote. */
export function untrustedTexts(theme: ParsedTheme, extra: readonly string[] = []): string[] {
  const out = new Set<string>()
  const add = (v: unknown, depth = 0): void => {
    if (depth > 8) return
    if (typeof v === 'string') out.add(v)
    else if (Array.isArray(v)) v.forEach((x) => add(x, depth + 1))
    else if (isObject(v)) Object.values(v).forEach((x) => add(x, depth + 1))
  }
  add(theme.manifest.name)
  for (const t of theme.tokens) {
    if (t.description) out.add(t.description)
    add(t.extensions)
    out.add(t.file)
  }
  for (const x of extra) out.add(x)
  return [...out].map(squash).filter((t) => t.length >= COPY_MIN_CHARS)
}

const group = (theme: ParsedTheme, path: string) =>
  SHADES.map((s) => theme.resolved.light.get(`${path}.${s}`))

/** Why a proposed value cannot be used for a target, or undefined when it can. */
function valueReason(theme: ParsedTheme, target: Target, value: unknown) {
  const alias = refPath(value)
  if (typeof value === 'string' && value.includes('{') && !alias)
    return 'an alias must be exactly {path}'
  if (alias) {
    if (target.kind === 'enum') return 'this target takes a value, not an alias'
    if (target.kind === 'scale') {
      const children = group(theme, alias)
      return children.every((c) => c?.type === 'color')
        ? undefined
        : `${alias} is not a colour scale with all eleven shades`
    }
    const token = theme.resolved.light.get(alias)
    if (!token) return `${alias} does not exist`
    if (token.type !== target.kind)
      return `${alias} is a ${token.type} and this target needs a ${target.kind}`
    return undefined
  }
  switch (target.kind) {
    case 'scale':
    case 'color': {
      if (typeof value === 'string')
        return HEX_COLOR.test(value) ? undefined : 'a colour is a hex value or a DTCG colour object'
      if (!isObject(value)) return 'a colour is a hex value or a DTCG colour object'
      if (Object.keys(value).some((k) => !['colorSpace', 'components', 'alpha', 'hex'].includes(k)))
        return 'a colour object has colorSpace, components, alpha and hex only'
      return valueProblem('color', value)
    }
    case 'dimension': {
      if (!isObject(value) || Object.keys(value).some((k) => k !== 'value' && k !== 'unit'))
        return 'a length is { value, unit }'
      if (value.unit !== 'px' && value.unit !== 'rem') return 'a length is in px or rem'
      return valueProblem('dimension', value)
    }
    case 'fontFamily': {
      const names = typeof value === 'string' ? [value] : value
      if (!Array.isArray(names) || names.length === 0 || names.some((n) => typeof n !== 'string'))
        return 'a font family is a name or a list of names'
      return names.every((n: string) => FONT_NAME.test(n))
        ? undefined
        : 'a font name is letters, digits, spaces and hyphens'
    }
    case 'enum':
      return typeof value === 'string' && (DENSITIES as readonly string[]).includes(value)
        ? undefined
        : `use one of ${DENSITIES.join(', ')}`
  }
}

/**
 * Checks the output of one mapping run. Output that breaks any rule is discarded as a whole: the problems say
 * why, and nothing in `accepted`, `needsPerson` or `conflicts` is safe to use. Output that passes is sorted for a
 * person: confident, low confidence, or in conflict. Nothing is ever resolved here.
 */
export function checkSuggestions(
  output: unknown,
  theme: ParsedTheme,
  policy: SuggestionPolicy,
): SuggestionCheck {
  const check = shapeValidator()
  if (!check(output)) {
    const first = (check.errors ?? []).slice(0, 5).map((e) => {
      const where = e.instancePath.replace(/^\//, '').replace(/\//g, '.') || 'the output'
      return `${where} ${e.message}`
    })
    return empty(first.map((reason) => problem('suggestion-shape', { reason })))
  }
  const list = output as Suggestion[]
  const problems: Problem[] = []
  const threshold = policy.minConfidence ?? DEFAULT_MIN_CONFIDENCE
  const tokenPaths = new Set(theme.tokens.map((t) => t.path))
  const byFilePath = new Map(theme.tokens.map((t) => [`${t.file}\n${t.path}`, t]))
  const files = new Set(theme.tokens.map((t) => t.file))
  const untrusted = untrustedTexts(theme, policy.untrusted)

  for (const s of list) {
    const at = s.canonicalTarget
    if (!tokenPaths.has(s.sourceToken))
      problems.push(problem('suggestion-source-unknown', { path: s.sourceToken }))

    for (const ev of s.evidence) {
      const token = byFilePath.get(`${ev.file}\n${ev.path}`)
      let reason: string | undefined
      if (!files.has(ev.file)) reason = `${ev.file} is not a token file of the package`
      else if (!token) reason = `${ev.path} is not in ${ev.file}`
      else if (ev.line !== undefined && ev.line !== token.line)
        reason = `${ev.path} is not on line ${ev.line}`
      if (reason)
        problems.push(problem('suggestion-evidence-invalid', { path: s.sourceToken, reason }))
    }

    const target = TARGETS.get(at)
    if (!target) {
      problems.push(problem('suggestion-target-unknown', { path: at }))
      continue
    }
    if (target.stage === 'b' && policy.stage === 'a')
      problems.push(problem('suggestion-stage', { path: at }))

    const bad = valueReason(theme, target, s.proposedValue)
    if (bad) problems.push(problem('suggestion-value-invalid', { path: at, reason: bad }))

    if (!PLAIN_REASON.test(s.reason) || s.reason.includes('://'))
      problems.push(
        problem('suggestion-text-unsafe', {
          path: at,
          reason: 'use letters, digits and simple punctuation only',
        }),
      )
    if (copiesAny(squash(s.reason), untrusted))
      problems.push(problem('suggestion-copies-input', { path: at }))
  }
  if (problems.length) return empty(problems)

  const byTarget = new Map<string, CheckedSuggestion[]>()
  for (const s of list) {
    const checked: CheckedSuggestion = { ...s, needsPerson: s.confidence < threshold }
    byTarget.set(s.canonicalTarget, [...(byTarget.get(s.canonicalTarget) ?? []), checked])
  }
  const result: SuggestionCheck = {
    ok: true,
    problems: [],
    accepted: [],
    needsPerson: [],
    conflicts: [],
  }
  for (const [target, group] of byTarget) {
    if (group.length > 1) result.conflicts.push({ target, suggestions: group })
    else if (group[0]!.needsPerson) result.needsPerson.push(group[0]!)
    else result.accepted.push(group[0]!)
  }
  return result
}
