import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

export type Tier = 'primitive' | 'semantic' | 'chat' | 'component'
export type Mode = 'base' | 'light' | 'dark' | 'compact'
export type ResolveMode = 'light' | 'dark' | 'compact'

export interface Token {
  /** Dot path, for example `color.bg.default`. */
  path: string
  tier: Tier
  mode: Mode
  type: string
  /** Raw `$value` as authored (may contain `{references}`). */
  value: unknown
  description?: string
  ext: DsExtensions
  /** Source file relative to `src`, with forward slashes. */
  file: string
}

export interface DsExtensions {
  /** Nuxt UI CSS variable this token mirrors, for example `--ui-bg`. */
  nuxtUi?: string
  /** Verbatim CSS value override. */
  css?: string
  /** Alpha (0 to 1) applied to a colour reference with color-mix. */
  alpha?: number
  /** Value used under `prefers-reduced-motion: reduce`. */
  reducedMotion?: string
}

export interface SourceFile {
  /** Path relative to `src`, with forward slashes, for example `semantic/color.light.json`. */
  file: string
  json: unknown
}

const TIER_BY_DIR: Record<string, Tier | 'density'> = {
  primitives: 'primitive',
  semantic: 'semantic',
  chat: 'chat',
  component: 'component',
  density: 'density',
}

export class TokenLoadError extends Error {}

function modeFor(file: string): Mode {
  if (file.startsWith('density/')) return 'compact'
  if (/\.light\.json$/.test(file)) return 'light'
  if (/\.dark\.json$/.test(file)) return 'dark'
  return 'base'
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

/** Reads every `*.json` under `srcDir` (primitives, semantic, chat, component, density). */
export function readSourceFiles(srcDir: string): SourceFile[] {
  const out: SourceFile[] = []
  for (const dir of Object.keys(TIER_BY_DIR)) {
    const abs = join(srcDir, dir)
    let entries: string[]
    try {
      entries = readdirSync(abs)
    } catch {
      continue
    }
    for (const name of entries.sort()) {
      const full = join(abs, name)
      if (!statSync(full).isFile() || !name.endsWith('.json')) continue
      const file = relative(srcDir, full).split(sep).join('/')
      out.push({ file, json: JSON.parse(readFileSync(full, 'utf8')) })
    }
  }
  return out
}

/** Flattens DTCG files into tokens, inheriting `$type` from groups. Density files take the tier of the token they override. */
export function loadTokens(files: SourceFile[]): Token[] {
  const tokens: Token[] = []
  const pending: Token[] = []

  for (const { file, json } of files) {
    const dir = file.split('/')[0] ?? ''
    const tierOrDensity = TIER_BY_DIR[dir]
    if (!tierOrDensity) throw new TokenLoadError(`${file}: unknown source folder "${dir}"`)
    const mode = modeFor(file)

    const walk = (node: unknown, path: string[], inheritedType: string | undefined) => {
      if (!isObject(node)) throw new TokenLoadError(`${file}: "${path.join('.')}" is not an object`)
      const groupType = typeof node.$type === 'string' ? node.$type : inheritedType
      if ('$value' in node) {
        const ext = (
          isObject(node.$extensions) && isObject(node.$extensions.ds) ? node.$extensions.ds : {}
        ) as DsExtensions
        const token: Token = {
          path: path.join('.'),
          tier: tierOrDensity === 'density' ? 'semantic' : tierOrDensity,
          mode,
          type: groupType ?? '',
          value: node.$value,
          description: typeof node.$description === 'string' ? node.$description : undefined,
          ext,
          file,
        }
        if (tierOrDensity === 'density') pending.push(token)
        else tokens.push(token)
        return
      }
      for (const [key, child] of Object.entries(node)) {
        if (key.startsWith('$')) continue
        walk(child, [...path, key], groupType)
      }
    }
    walk(json, [], undefined)
  }

  // Density overrides inherit the tier of the base token they override.
  for (const t of pending) {
    const base = tokens.find((b) => b.path === t.path && b.mode === 'base')
    if (!base) throw new TokenLoadError(`${t.file}: density override "${t.path}" has no base token`)
    tokens.push({ ...t, tier: base.tier })
  }
  return tokens
}

const REF = /^\{([^{}]+)\}$/

export function refPath(value: unknown): string | undefined {
  return typeof value === 'string' ? REF.exec(value)?.[1] : undefined
}

/** Every `{reference}` string found anywhere inside a value (composites included). */
export function collectRefs(value: unknown, into: string[] = []): string[] {
  const r = refPath(value)
  if (r) into.push(r)
  else if (Array.isArray(value)) value.forEach((v) => collectRefs(v, into))
  else if (isObject(value)) Object.values(value).forEach((v) => collectRefs(v, into))
  return into
}

export class Resolver {
  private readonly byPath = new Map<string, Token[]>()

  constructor(public readonly tokens: Token[]) {
    for (const t of tokens) {
      const list = this.byPath.get(t.path)
      if (list) list.push(t)
      else this.byPath.set(t.path, [t])
    }
  }

  has(path: string): boolean {
    return this.byPath.has(path)
  }

  /** The token that applies in `mode`: a mode-specific one wins over the base one. */
  get(path: string, mode: ResolveMode): Token | undefined {
    const list = this.byPath.get(path)
    if (!list) return undefined
    return list.find((t) => t.mode === mode) ?? list.find((t) => t.mode === 'base')
  }

  /** Base token (the one that defines the path's tier and description). */
  base(path: string): Token | undefined {
    const list = this.byPath.get(path)
    return list?.find((t) => t.mode === 'base') ?? list?.[0]
  }

  /** Resolves all references to concrete values. Throws on a missing or circular reference. */
  resolve(value: unknown, mode: ResolveMode, seen: string[] = []): unknown {
    const r = refPath(value)
    if (r) {
      if (seen.includes(r))
        throw new TokenLoadError(`Circular reference: ${[...seen, r].join(' -> ')}`)
      const target = this.get(r, mode)
      if (!target) throw new TokenLoadError(`Unresolved reference {${r}}`)
      return this.resolve(target.value, mode, [...seen, r])
    }
    if (Array.isArray(value)) return value.map((v) => this.resolve(v, mode, seen))
    if (isObject(value)) {
      return Object.fromEntries(
        Object.entries(value).map(([k, v]) => [k, this.resolve(v, mode, seen)]),
      )
    }
    return value
  }

  /** Reference chain from a token to its final primitive, for docs. */
  chain(token: Token, mode: ResolveMode): string[] {
    const out: string[] = []
    let current: Token | undefined = token
    while (current) {
      const r = refPath(current.value)
      if (!r) break
      out.push(r)
      current = this.get(r, mode)
    }
    return out
  }
}

export function cssVarName(path: string): string {
  return `--p-${path.replace(/\./g, '-')}`
}
