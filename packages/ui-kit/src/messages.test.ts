import { describe, expect, it } from 'vitest'
import { defaultMessages } from './messages'
import { format } from './composables/useMessages'

const entries = Object.entries(defaultMessages)

// The content rules, as a test: plain, calm, sentence case.
describe('default messages follow the content rules', () => {
  it('has a good number of messages', () => {
    expect(entries.length).toBeGreaterThan(100)
  })

  it.each(entries)('%s: sentence case, no exclamation mark, no filler', (_key, text) => {
    expect(text.length).toBeGreaterThan(0)
    expect(text).not.toContain('!')
    expect(text).not.toMatch(/\b(please|oops|sorry|whoops|uh-oh)\b/i)
    expect(text).not.toMatch(/^\s|\s$|\s{2}/)
    // Sentence case: the first letter is upper case (or the text starts with a placeholder).
    expect(text[0] === '{' || text[0] === text[0]!.toUpperCase()).toBe(true)
    // No Title Case Words in the middle (an acronym such as AI is fine).
    expect(text).not.toMatch(/\s[A-Z][a-z]+\s[A-Z][a-z]+\s[A-Z][a-z]+/)
  })

  it('never shows internal jargon', () => {
    for (const [, text] of entries)
      expect(text).not.toMatch(/\b(payload|event|escalation|ERR_|null|undefined|webhook)\b/i)
  })

  it('uses only known placeholders', () => {
    const known = new Set([
      'name',
      'count',
      'time',
      'text',
      'sources',
      'percent',
      'reason',
      'title',
      'revision',
      'tenant',
      'passed',
      'total',
      'target',
    ])
    for (const [, text] of entries) {
      for (const m of text.matchAll(/\{(\w+)\}/g))
        expect(known.has(m[1]!), `${text}: {${m[1]}}`).toBe(true)
    }
  })
})

describe('format', () => {
  it('fills placeholders and leaves unknown ones visible', () => {
    expect(format('{name} is typing', { name: 'Ada' })).toBe('Ada is typing')
    expect(format('{count} unread', { count: 3 })).toBe('3 unread')
    expect(format('Hello {who}')).toBe('Hello {who}')
  })
})
