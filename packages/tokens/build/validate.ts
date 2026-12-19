import {
  collectRefs,
  cssVarName,
  refPath,
  Resolver,
  type ResolveMode,
  type Token,
} from './model.ts'
import { isColorValue, TYPOGRAPHY_FIELDS, TYPOGRAPHY_FIELD_TYPE } from '../src/dtcg/index.ts'

export interface Violation {
  rule: string
  token?: string
  message: string
}

const KNOWN_TYPES = new Set([
  'color',
  'dimension',
  'duration',
  'number',
  'fontWeight',
  'fontFamily',
  'cubicBezier',
  'shadow',
  'typography',
])

const SEGMENT = /^[a-z0-9]+(-[a-z0-9]+)*$/

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const isDim = (v: unknown, units: string[]) =>
  isObj(v) && typeof v.value === 'number' && typeof v.unit === 'string' && units.includes(v.unit)

/** Returns an error message when a literal (reference-free) value does not match its DTCG type. */
function checkLiteral(type: string, value: unknown): string | undefined {
  switch (type) {
    case 'color':
      if (!isColorValue(value))
        return 'colour must be { colorSpace, components: [3 numbers], alpha?, hex? }'
      if (!['oklch', 'srgb'].includes(value.colorSpace))
        return `unsupported colour space "${value.colorSpace}"`
      if (!value.components.every((n) => typeof n === 'number'))
        return 'colour components must be numbers'
      if (value.alpha !== undefined && (value.alpha < 0 || value.alpha > 1))
        return 'alpha must be between 0 and 1'
      return undefined
    case 'dimension':
      return isDim(value, ['px', 'rem'])
        ? undefined
        : 'dimension must be { value: number, unit: "px" | "rem" }'
    case 'duration':
      return isDim(value, ['ms', 's'])
        ? undefined
        : 'duration must be { value: number, unit: "ms" | "s" }'
    case 'number':
      return typeof value === 'number' ? undefined : 'value must be a number'
    case 'fontWeight':
      return typeof value === 'number' || typeof value === 'string'
        ? undefined
        : 'font weight must be a number or string'
    case 'fontFamily':
      return typeof value === 'string' ||
        (Array.isArray(value) && value.every((v) => typeof v === 'string'))
        ? undefined
        : 'font family must be a string or an array of strings'
    case 'cubicBezier':
      return Array.isArray(value) && value.length === 4 && value.every((n) => typeof n === 'number')
        ? undefined
        : 'cubic bezier must be an array of 4 numbers'
    case 'shadow': {
      const layers = Array.isArray(value) ? value : [value]
      for (const l of layers) {
        if (!isObj(l)) return 'shadow layer must be an object'
        const msg =
          checkLiteral('color', l.color) ??
          ['offsetX', 'offsetY', 'blur', 'spread']
            .map((k) => checkLiteral('dimension', l[k]))
            .find(Boolean)
        if (msg) return `shadow: ${msg}`
      }
      return undefined
    }
    case 'typography': {
      if (!isObj(value)) return 'typography must be an object'
      for (const f of TYPOGRAPHY_FIELDS) {
        if (!(f in value)) return `typography is missing "${f}"`
      }
      return undefined
    }
    default:
      return `unknown $type "${type}"`
  }
}

/** All leaf values of a (possibly composite) value. */
function leaves(value: unknown, out: unknown[] = []): unknown[] {
  if (Array.isArray(value)) value.forEach((v) => leaves(v, out))
  else if (isObj(value)) Object.values(value).forEach((v) => leaves(v, out))
  else out.push(value)
  return out
}

export function validate(tokens: Token[]): Violation[] {
  const out: Violation[] = []
  const add = (rule: string, message: string, token?: Token) =>
    out.push({ rule, message, token: token?.path })
  const r = new Resolver(tokens)

  for (const t of tokens) {
    // Rule 6: naming.
    for (const seg of t.path.split('.')) {
      if (!SEGMENT.test(seg))
        add('naming', `"${t.path}": segment "${seg}" must be lowercase kebab-case`, t)
    }

    // Rule 1: valid DTCG.
    if (!KNOWN_TYPES.has(t.type)) {
      add('dtcg', `"${t.path}" (${t.file}) has no known $type ("${t.type}")`, t)
      continue
    }
    const refs = collectRefs(t.value)
    if (refs.length === 0) {
      const msg = checkLiteral(t.type, t.value)
      if (msg) add('dtcg', `"${t.path}" (${t.file}): ${msg}`, t)
    }
    for (const ref of refs) {
      if (!r.has(ref)) add('dtcg', `"${t.path}" (${t.file}) references missing token {${ref}}`, t)
    }
    if (t.type === 'typography' && isObj(t.value)) {
      for (const f of TYPOGRAPHY_FIELDS) {
        if (!(f in t.value)) add('dtcg', `"${t.path}": typography is missing "${f}"`, t)
        const ref = refPath(t.value[f])
        const target = ref ? r.base(ref) : undefined
        if (ref && target && target.type !== TYPOGRAPHY_FIELD_TYPE[f]) {
          add(
            'dtcg',
            `"${t.path}": field "${f}" references {${ref}} of type ${target.type}, expected ${TYPOGRAPHY_FIELD_TYPE[f]}`,
            t,
          )
        }
      }
    } else {
      const ref = refPath(t.value)
      const target = ref ? r.base(ref) : undefined
      if (ref && target && target.type && target.type !== t.type) {
        add('dtcg', `"${t.path}" (${t.type}) references {${ref}} of type ${target.type}`, t)
      }
    }
    if (t.ext.nuxtUi !== undefined && !/^--ui-[a-z0-9-]+$/.test(t.ext.nuxtUi)) {
      add('dtcg', `"${t.path}": $extensions.ds.nuxtUi must be a --ui-* variable`, t)
    }

    // Rule 3: description on semantic, chat and component tokens.
    if (t.tier !== 'primitive' && !t.description?.trim()) {
      add('description', `"${t.path}" (${t.file}) needs a $description`, t)
    }

    // Rule 4: semantic, chat and component values are references only.
    if (t.tier !== 'primitive') {
      const raw = leaves(t.value).filter((v) => refPath(v) === undefined)
      if (raw.length > 0 && !t.ext.css) {
        add(
          'raw-value',
          `"${t.path}" (${t.file}) holds a raw value; only primitives may. Reference a primitive or semantic token`,
          t,
        )
      }
    }

    // Rules 5 and 7: tier boundaries.
    for (const ref of refs) {
      const target = r.base(ref)
      if (!target) continue
      if (t.tier === 'component' && target.tier !== 'semantic' && target.tier !== 'chat') {
        add(
          target.tier === 'primitive' ? 'primitive-outside-semantic' : 'component-reference',
          `component token "${t.path}" references {${ref}} (${target.tier}); components may reference semantic or chat tokens only`,
          t,
        )
      }
      if (t.tier === 'chat' && target.tier !== 'semantic') {
        add(
          target.tier === 'primitive' ? 'primitive-outside-semantic' : 'chat-reference',
          `chat token "${t.path}" references {${ref}} (${target.tier}); chat tokens may reference semantic tokens only`,
          t,
        )
      }
      if (t.tier === 'semantic' && target.tier !== 'primitive' && target.tier !== 'semantic') {
        add(
          'semantic-reference',
          `semantic token "${t.path}" references {${ref}} (${target.tier})`,
          t,
        )
      }
      if (t.tier === 'primitive')
        add('primitive-reference', `primitive "${t.path}" must not reference other tokens`, t)
    }
  }

  // Rule 2: every semantic colour has a light and a dark value.
  const lightPaths = new Set(tokens.filter((t) => t.mode === 'light').map((t) => t.path))
  const darkPaths = new Set(tokens.filter((t) => t.mode === 'dark').map((t) => t.path))
  for (const p of lightPaths)
    if (!darkPaths.has(p)) add('light-dark', `"${p}" has a light value but no dark value`)
  for (const p of darkPaths)
    if (!lightPaths.has(p)) add('light-dark', `"${p}" has a dark value but no light value`)
  for (const p of lightPaths) {
    if (tokens.some((t) => t.path === p && t.mode === 'base'))
      add('light-dark', `"${p}" is defined both as base and as light/dark`)
  }

  // Duplicate definitions within the same mode.
  const seen = new Map<string, Token>()
  for (const t of tokens) {
    const key = `${t.path}@${t.mode}`
    const prev = seen.get(key)
    if (prev)
      add(
        'duplicate',
        `"${t.path}" is defined twice for mode ${t.mode} (${prev.file}, ${t.file})`,
        t,
      )
    seen.set(key, t)
  }

  // Circular and unresolved references, in every mode that applies.
  for (const t of tokens) {
    const modes: ResolveMode[] = t.mode === 'base' ? ['light', 'dark'] : [t.mode]
    for (const m of modes) {
      try {
        r.resolve(t.value, m)
      } catch (e) {
        add('dtcg', `"${t.path}" (${m}): ${(e as Error).message}`, t)
        break
      }
    }
  }

  // Rule 8: two different token paths must not emit the same CSS variable.
  const names = new Map<string, string>()
  for (const path of new Set(tokens.filter((t) => t.tier !== 'primitive').map((t) => t.path))) {
    const name = cssVarName(path)
    const prev = names.get(name)
    if (prev && prev !== path) add('css-collision', `"${path}" and "${prev}" both emit ${name}`)
    names.set(name, path)
  }

  return out
}
