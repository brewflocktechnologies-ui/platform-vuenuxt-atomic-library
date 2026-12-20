import Ajv2020 from 'ajv/dist/2020.js'
import { converter, parse as parseCss } from 'culori'
import {
  colorToCss,
  isColorValue,
  refPath,
  type ColorValue,
} from '@brewflocktechnologies-ui/ui-tokens/dtcg'
import { CONTRACT, type ThemeManifest } from './contract.js'
import { packageSchema } from './generated/schemas.js'
import { errorLine, keyLines } from './locate.js'
import { problem } from './messages.js'
import { sha256Integrity } from './sha256.js'
import type {
  FlatToken,
  PackageFiles,
  ParseResult,
  Problem,
  ResolvedMap,
  ResolvedToken,
  TokenMode,
} from './types.js'

/** What the parser accepts. A larger file is refused before it is read. */
export const PARSE_LIMITS = { maxFileBytes: 1024 * 1024, maxDepth: 12 } as const

/** The token types of the DTCG 2025.10 format. */
const DTCG_TYPES = new Set([
  'color',
  'dimension',
  'fontFamily',
  'fontWeight',
  'duration',
  'cubicBezier',
  'number',
  'strokeStyle',
  'border',
  'transition',
  'shadow',
  'gradient',
  'typography',
])

const toRgb = converter('rgb')

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

let validator: ReturnType<Ajv2020['compile']> | undefined
function manifestValidator() {
  validator ??= new Ajv2020({ strict: true, allErrors: true }).compile(packageSchema as object)
  return validator
}

const byteLength = (text: string) => new TextEncoder().encode(text).length

function readJson(
  files: PackageFiles,
  file: string,
  problems: Problem[],
): { json: unknown; text: string } | undefined {
  const raw = files[file]
  const decoded = raw instanceof Uint8Array ? new TextDecoder().decode(raw) : raw
  // A byte order mark (some editors and Windows PowerShell add one) is not part of the JSON.
  const text = decoded?.replace(/^\uFEFF/, '')
  if (text === undefined) {
    problems.push(problem('file-missing', { file }, { file }))
    return undefined
  }
  if (byteLength(text) > PARSE_LIMITS.maxFileBytes) {
    problems.push(problem('file-too-large', { file, limit: '1 MB' }, { file }))
    return undefined
  }
  try {
    return { json: JSON.parse(text) as unknown, text }
  } catch (e) {
    const reason = e instanceof Error ? e.message : 'unreadable'
    problems.push(
      problem('json-invalid', { file, reason }, { file, line: errorLine(text, reason) }),
    )
    return undefined
  }
}

/** Reads the manifest and checks it against the schema. */
export function parseManifest(
  files: PackageFiles,
  problems: Problem[],
): { manifest: ThemeManifest; text: string } | undefined {
  const read = readJson(files, 'manifest.json', problems)
  if (!read) return undefined
  const m = read.json
  if (isObject(m) && m.dtcg !== undefined && m.dtcg !== CONTRACT.dtcg) {
    problems.push(
      problem(
        'dtcg-version-unsupported',
        { found: String(m.dtcg), expected: CONTRACT.dtcg },
        { path: 'dtcg', file: 'manifest.json' },
      ),
    )
    return undefined
  }
  const validate = manifestValidator()
  if (!validate(m)) {
    for (const e of validate.errors ?? []) {
      const where = e.instancePath.replace(/^\//, '').replace(/\//g, '.')
      const reason =
        e.keyword === 'required'
          ? `${(e.params as { missingProperty: string }).missingProperty} is required`
          : where === 'tenantId' && e.keyword === 'pattern'
            ? 'tenantId must be 3 to 40 characters: lower-case letters, digits and hyphens, starting and ending with a letter or digit'
            : `${where || 'the manifest'} ${e.message}`
      problems.push(
        problem(
          'manifest-invalid',
          { reason },
          { path: where || undefined, file: 'manifest.json' },
        ),
      )
    }
    return undefined
  }
  return { manifest: m as unknown as ThemeManifest, text: read.text }
}

/** Walks a DTCG file into its tokens. A node with `$value` is a token; `$type` is inherited from groups. */
function flatten(
  json: unknown,
  file: string,
  mode: TokenMode,
  lines: Map<string, number>,
  problems: Problem[],
): FlatToken[] {
  const out: FlatToken[] = []
  if (!isObject(json)) {
    problems.push(
      problem(
        'token-value-invalid',
        { path: file, type: 'token file', reason: 'it must be an object' },
        { file },
      ),
    )
    return out
  }
  let deep = false
  const walk = (
    node: Record<string, unknown>,
    path: string[],
    inherited: string | undefined,
    depth: number,
  ) => {
    const type = typeof node.$type === 'string' ? node.$type : inherited
    if ('$value' in node) {
      out.push({
        path: path.join('.'),
        mode,
        type,
        value: node.$value,
        file,
        line: lines.get(path.join('.')),
        extensions: node.$extensions,
        description: typeof node.$description === 'string' ? node.$description : undefined,
      })
      return
    }
    if (depth >= PARSE_LIMITS.maxDepth) {
      if (!deep)
        problems.push(
          problem(
            'nesting-too-deep',
            { path: path.join('.'), limit: PARSE_LIMITS.maxDepth },
            { path: path.join('.'), file },
          ),
        )
      deep = true
      return
    }
    for (const [key, child] of Object.entries(node)) {
      if (key.startsWith('$')) continue
      if (!isObject(child)) {
        problems.push(
          problem(
            'token-value-invalid',
            {
              path: [...path, key].join('.'),
              type: 'token or group',
              reason: 'it must be an object',
            },
            { path: [...path, key].join('.'), file, line: lines.get([...path, key].join('.')) },
          ),
        )
        continue
      }
      walk(child, [...path, key], type, depth + 1)
    }
  }
  walk(json, [], undefined, 0)
  return out
}

const lookup = (tokens: FlatToken[], mode: 'light' | 'dark') => {
  const m = new Map<string, FlatToken>()
  for (const t of tokens) if (t.mode === 'base') m.set(t.path, t)
  for (const t of tokens) if (t.mode === mode) m.set(t.path, t)
  return m
}

/** Checks that a value has the shape its type needs. Returns the reason when it does not. */
export function valueProblem(type: string, value: unknown): string | undefined {
  switch (type) {
    case 'color':
      if (isColorValue(value)) {
        try {
          colorToCss(value as ColorValue)
          return undefined
        } catch (e) {
          return e instanceof Error ? e.message.toLowerCase() : 'it cannot be read'
        }
      }
      return typeof value === 'string' && parseCss(value) ? undefined : 'it is not a colour'
    case 'dimension':
    case 'duration':
      return isObject(value) && typeof value.value === 'number' && typeof value.unit === 'string'
        ? undefined
        : 'it needs a number and a unit'
    case 'fontFamily':
      return typeof value === 'string' ||
        (Array.isArray(value) && value.length > 0 && value.every((v) => typeof v === 'string'))
        ? undefined
        : 'it must be a name or a list of names'
    case 'fontWeight':
    case 'number':
      return typeof value === 'number' ? undefined : 'it must be a number'
    case 'cubicBezier':
      return Array.isArray(value) && value.length === 4 && value.every((v) => typeof v === 'number')
        ? undefined
        : 'it needs four numbers'
    default:
      return value === undefined || value === null ? 'it is empty' : undefined
  }
}

/** Reads a hex or CSS colour string into the DTCG colour object. Undefined when it is not a colour. */
export function colorFromString(text: string): ColorValue | undefined {
  const parsed = parseCss(text)
  if (!parsed) return undefined
  const { r, g, b, alpha } = toRgb(parsed)
  return { colorSpace: 'srgb', components: [r, g, b], alpha: alpha ?? 1 }
}

/** Resolves aliases for one mode, reporting a missing target or a circle once each. */
function resolveMode(
  tokens: FlatToken[],
  mode: 'light' | 'dark',
  problems: Problem[],
  seenCycles: Set<string>,
): ResolvedMap {
  const byPath = lookup(tokens, mode)
  const resolved: ResolvedMap = new Map()
  const failed = new Set<string>()

  const resolveToken = (t: FlatToken, chain: string[]): ResolvedToken | undefined => {
    const done = resolved.get(t.path)
    if (done) return done
    if (failed.has(t.path)) return undefined
    const target = refPath(t.value)
    let type = t.type
    let value = t.value
    let aliasOf: string | undefined
    if (target !== undefined) {
      if (chain.includes(target) || target === t.path) {
        const circle = [
          ...chain.slice(chain.indexOf(target) === -1 ? 0 : chain.indexOf(target)),
          t.path,
          target,
        ]
        const key = [...new Set(circle)].sort().join('|')
        if (!seenCycles.has(key)) {
          seenCycles.add(key)
          problems.push(
            problem(
              'alias-cycle',
              { chain: circle.map((c) => `{${c}}`).join(' to ') },
              { path: t.path, file: t.file, line: t.line },
            ),
          )
        }
        failed.add(t.path)
        return undefined
      }
      const next = byPath.get(target)
      if (!next) {
        problems.push(
          problem(
            'alias-missing',
            { path: t.path, target },
            { path: t.path, file: t.file, line: t.line },
          ),
        )
        failed.add(t.path)
        return undefined
      }
      const inner = resolveToken(next, [...chain, t.path])
      if (!inner) {
        failed.add(t.path)
        return undefined
      }
      type = type ?? inner.type
      value = inner.value
      aliasOf = target
    }
    if (type === undefined || !DTCG_TYPES.has(type)) {
      problems.push(
        problem(
          'token-type-unknown',
          { path: t.path, type: type ?? '' },
          { path: t.path, file: t.file, line: t.line },
        ),
      )
      failed.add(t.path)
      return undefined
    }
    if (aliasOf === undefined) {
      const reason = valueProblem(type, value)
      if (reason) {
        problems.push(
          problem(
            'token-value-invalid',
            { path: t.path, type, reason },
            { path: t.path, file: t.file, line: t.line },
          ),
        )
        failed.add(t.path)
        return undefined
      }
      if (type === 'color' && typeof value === 'string') {
        const asObject = colorFromString(value)
        if (asObject) {
          problems.push(
            problem(
              'color-hex-string',
              { path: t.path },
              { path: t.path, file: t.file, line: t.line },
            ),
          )
          value = asObject
        }
      }
    }
    const out: ResolvedToken = { path: t.path, type, value, file: t.file, line: t.line, aliasOf }
    resolved.set(t.path, out)
    return out
  }

  for (const t of byPath.values()) resolveToken(t, [])
  return resolved
}

/** Reads a package: the manifest, then each token file, then resolves aliases for light and dark. */
export function parse(files: PackageFiles): ParseResult {
  const problems: Problem[] = []
  const m = parseManifest(files, problems)
  if (!m) return { problems }
  const { manifest } = m

  const tokens: FlatToken[] = []
  const sources: Array<[string, string]> = [['manifest.json', m.text]]
  for (const mode of ['base', 'light', 'dark'] as const) {
    const file = manifest.tokens?.[mode]
    if (!file) continue
    const read = readJson(files, file, problems)
    if (!read) continue
    const lines = keyLines(read.text)
    sources.push([file, read.text])
    tokens.push(...flatten(read.json, file, mode, lines, problems))
  }

  const seenCycles = new Set<string>()
  const light = resolveMode(tokens, 'light', problems, seenCycles)
  const dark = resolveMode(tokens, 'dark', problems, seenCycles)
  // The same problem can be found in both modes; keep one.
  const seen = new Set<string>()
  const unique = problems.filter((p) => {
    const key = `${p.code}|${p.path ?? ''}|${p.file ?? ''}|${p.message}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })

  return {
    theme: {
      manifest,
      tokens,
      resolved: { light, dark },
      sourceHash: sha256Integrity(
        JSON.stringify(sources.map(([f, t]) => [f, t.replace(/\r\n/g, '\n')])),
      ),
    },
    problems: unique,
  }
}
