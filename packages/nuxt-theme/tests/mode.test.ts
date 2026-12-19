import { describe, expect, it } from 'vitest'
import { pickMode, readCookie } from '../src/core/mode'

describe('readCookie', () => {
  it('finds a cookie among others', () => {
    expect(readCookie('a=1; p-mode=dark; b=2', 'p-mode')).toBe('dark')
  })
  it('returns undefined for a missing header or cookie', () => {
    expect(readCookie(undefined, 'p-mode')).toBeUndefined()
    expect(readCookie(null, 'p-mode')).toBeUndefined()
    expect(readCookie('a=1', 'p-mode')).toBeUndefined()
  })
  it('skips parts with no equals sign and does not match a longer name', () => {
    expect(readCookie('junk; xp-mode=dark; p-mode=light', 'p-mode')).toBe('light')
  })
  it('decodes values, and gives up on a bad escape instead of throwing', () => {
    expect(readCookie('p-mode=%64ark', 'p-mode')).toBe('dark')
    expect(readCookie('p-mode=%E0%A4%A', 'p-mode')).toBeUndefined()
  })
})

describe('pickMode', () => {
  it('uses the cookie when it is light or dark', () => {
    expect(pickMode('dark', 'light')).toBe('dark')
    expect(pickMode('light', 'dark')).toBe('light')
  })
  it('falls back to the browser hint for system or unknown values', () => {
    expect(pickMode('system', 'dark')).toBe('dark')
    expect(pickMode(undefined, 'light')).toBe('light')
    expect(pickMode('<script>', 'dark')).toBe('dark')
  })
  it('is light when there is nothing to go on', () => {
    expect(pickMode(undefined, undefined)).toBe('light')
    expect(pickMode('system', 'no-preference')).toBe('light')
  })
})
