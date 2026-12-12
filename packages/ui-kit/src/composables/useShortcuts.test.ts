import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import {
  displayKeys,
  listShortcuts,
  normalizeKeys,
  resetShortcuts,
  useShortcuts,
} from './useShortcuts'

// Mod is Cmd on macOS and Ctrl elsewhere.
const mod: KeyboardEventInit = /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent)
  ? { metaKey: true }
  : { ctrlKey: true }

const press = (init: KeyboardEventInit, target: EventTarget = document.body) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }))

afterEach(resetShortcuts)

describe('shortcut registry', () => {
  it('runs the handler for the key, and not for others', () => {
    const next = vi.fn()
    useShortcuts([{ keys: 'j', description: 'Next conversation', handler: next }])
    press({ key: 'j' })
    press({ key: 'k' })
    expect(next).toHaveBeenCalledTimes(1)
  })

  it('does not hijack typing in a text field unless asked', () => {
    const next = vi.fn()
    const send = vi.fn()
    useShortcuts([
      { keys: 'j', description: 'Next', handler: next },
      { keys: 'Mod+Enter', description: 'Send', handler: send, allowInInput: true },
    ])
    const input = document.createElement('input')
    document.body.appendChild(input)
    press({ key: 'j' }, input)
    press({ key: 'Enter', ...mod }, input)
    expect(next).not.toHaveBeenCalled()
    expect(send).toHaveBeenCalledTimes(1)
    input.remove()
  })

  it('matches modifiers exactly', () => {
    const open = vi.fn()
    useShortcuts([{ keys: 'Ctrl+k', description: 'Open', handler: open }])
    press({ key: 'k' })
    press({ key: 'k', ctrlKey: true, shiftKey: true })
    expect(open).not.toHaveBeenCalled()
    press({ key: 'k', ctrlKey: true })
    expect(open).toHaveBeenCalledTimes(1)
  })

  it('treats ? as one key, even though it needs Shift on most keyboards', () => {
    const help = vi.fn()
    useShortcuts([{ keys: '?', description: 'Shortcuts', handler: help }])
    press({ key: '?', shiftKey: true })
    expect(help).toHaveBeenCalledTimes(1)
  })

  it('ignores a key press that something else already handled, and IME composition', () => {
    const run = vi.fn()
    useShortcuts([{ keys: 'j', description: 'Next', handler: run }])
    const e = new KeyboardEvent('keydown', { key: 'j', bubbles: true, cancelable: true })
    e.preventDefault()
    document.body.dispatchEvent(e)
    press({ key: 'j', isComposing: true })
    expect(run).not.toHaveBeenCalled()
  })

  it('stops when its scope ends', () => {
    const run = vi.fn()
    const scope = effectScope()
    scope.run(() => useShortcuts([{ keys: 'j', description: 'Next', handler: run }]))
    press({ key: 'j' })
    scope.stop()
    press({ key: 'j' })
    expect(run).toHaveBeenCalledTimes(1)
    expect(listShortcuts()).toEqual([])
  })

  it('lists what is registered, for the shortcut sheet', () => {
    useShortcuts([
      {
        keys: 'j',
        description: 'Next conversation',
        scope: 'Conversations',
        handler: () => undefined,
      },
      { keys: 'Mod+k', description: 'Open the command palette', handler: () => undefined },
    ])
    expect(listShortcuts()).toEqual([
      { keys: 'j', description: 'Next conversation', scope: 'Conversations' },
      { keys: 'Mod+k', description: 'Open the command palette', scope: undefined },
    ])
  })

  it('warns when two shortcuts clash in the same scope', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    useShortcuts([{ keys: 'j', description: 'Next', scope: 'List', handler: () => undefined }])
    useShortcuts([{ keys: 'J', description: 'Down', scope: 'List', handler: () => undefined }])
    expect(warn).toHaveBeenCalledOnce()
    warn.mockRestore()
  })
})

describe('key helpers', () => {
  it('normalises combinations', () => {
    expect(normalizeKeys('Ctrl+K')).toBe('ctrl+k')
    expect(normalizeKeys('shift+Enter')).toBe('shift+enter')
    expect(normalizeKeys('Escape')).toBe('escape')
  })

  it('shows keys as separate caps', () => {
    expect(displayKeys('Mod+k').at(-1)).toBe('K')
    expect(displayKeys('Shift+Enter')).toEqual(['Shift', 'Enter'])
    expect(displayKeys('Escape')).toEqual(['Esc'])
    expect(displayKeys('?')).toEqual(['?'])
  })
})
