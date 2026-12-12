import { onScopeDispose } from 'vue'

/**
 * Keyboard shortcuts in one place. The shortcut sheet and the docs read the same registry, so what the sheet
 * shows is what works.
 *
 * Keys: a single key (`j`, `/`, `?`, `Escape`) with optional modifiers joined by `+`:
 * `Mod+k` (Ctrl on Windows and Linux, Cmd on macOS), `Shift+Enter`, `Alt+n`.
 */
export interface ShortcutDefinition {
  keys: string
  /** Plain-language description for the shortcut sheet: "Next conversation". */
  description: string
  /** Where it applies, for grouping: "Conversations", "Composer", "Global". */
  scope?: string
  handler: (event: KeyboardEvent) => void
  /** Also fire while the focus is in a text field. Off by default, so typing is never hijacked. */
  allowInInput?: boolean
}

interface Entry extends ShortcutDefinition {
  id: number
}

const entries = new Map<number, Entry>()
let nextId = 1
let listening = false

const isApple = () =>
  typeof navigator !== 'undefined' &&
  /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent)

/** Normalises a key combination so that `Mod+K` and `mod+k` are the same. */
export function normalizeKeys(keys: string): string {
  const parts = keys.split('+').map((p) => p.trim())
  const key = parts.pop() ?? ''
  const mods = new Set(parts.map((m) => m.toLowerCase()))
  const out: string[] = []
  if (mods.has('mod')) out.push(isApple() ? 'meta' : 'ctrl')
  if (mods.has('ctrl')) out.push('ctrl')
  if (mods.has('meta')) out.push('meta')
  if (mods.has('alt')) out.push('alt')
  if (mods.has('shift')) out.push('shift')
  return [...new Set(out), key.length === 1 ? key.toLowerCase() : key.toLowerCase()].join('+')
}

function eventKeys(e: KeyboardEvent): string {
  const out: string[] = []
  if (e.ctrlKey) out.push('ctrl')
  if (e.metaKey) out.push('meta')
  if (e.altKey) out.push('alt')
  // Shift is part of a symbol (`?` is Shift+/), so it only counts for named keys and for letters.
  if (e.shiftKey && (e.key.length > 1 || /[a-z]/i.test(e.key))) out.push('shift')
  out.push(e.key.toLowerCase())
  return out.join('+')
}

function typingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  return !!el && (el.isContentEditable || /^(input|textarea|select)$/i.test(el.tagName))
}

function onKeydown(e: KeyboardEvent) {
  if (e.defaultPrevented || e.isComposing) return
  const pressed = eventKeys(e)
  for (const entry of entries.values()) {
    if (normalizeKeys(entry.keys) !== pressed) continue
    if (typingTarget(e.target) && !entry.allowInInput) continue
    entry.handler(e)
    return
  }
}

function listen() {
  if (listening || typeof window === 'undefined') return
  window.addEventListener('keydown', onKeydown)
  listening = true
}

/** Registers shortcuts until the calling component or scope goes away. Warns about a clash in development. */
export function useShortcuts(definitions: ShortcutDefinition[]): () => void {
  listen()
  const ids = definitions.map((def) => {
    const clash = [...entries.values()].find(
      (e) =>
        normalizeKeys(e.keys) === normalizeKeys(def.keys) && (e.scope ?? '') === (def.scope ?? ''),
    )
    if (clash && import.meta.env?.DEV) {
      console.warn(
        `[platform-ui] The shortcut "${def.keys}" is already used for "${clash.description}" in "${def.scope ?? 'Global'}".`,
      )
    }
    const id = nextId++
    entries.set(id, { ...def, id })
    return id
  })
  const stop = () => ids.forEach((id) => entries.delete(id))
  onScopeDispose(stop, true)
  return stop
}

/** Every registered shortcut, for the shortcut sheet. */
export function listShortcuts(): Array<Pick<ShortcutDefinition, 'keys' | 'description' | 'scope'>> {
  return [...entries.values()].map(({ keys, description, scope }) => ({ keys, description, scope }))
}

/** How to show a key combination as separate keys: `Mod+k` becomes `['Ctrl', 'K']` or `['⌘', 'K']`. */
export function displayKeys(keys: string): string[] {
  const apple = isApple()
  const names: Record<string, string> = {
    mod: apple ? '⌘' : 'Ctrl',
    ctrl: 'Ctrl',
    meta: apple ? '⌘' : 'Win',
    alt: apple ? '⌥' : 'Alt',
    shift: 'Shift',
    escape: 'Esc',
  }
  return keys
    .split('+')
    .map((k) => names[k.trim().toLowerCase()] ?? (k.length === 1 ? k.toUpperCase() : k))
}

/** Test helper. */
export function resetShortcuts(): void {
  entries.clear()
}
