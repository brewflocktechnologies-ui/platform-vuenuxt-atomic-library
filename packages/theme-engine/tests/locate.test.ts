import { describe, expect, it } from 'vitest'
import { errorLine, keyLines } from '../src/locate'

describe('keyLines', () => {
  it('finds the line each key starts on', () => {
    const text =
      '{\n  "color": {\n    "action": {\n      "primary": { "$value": 1 }\n    }\n  },\n  "list": [\n    { "a": 2 }\n  ]\n}'
    const lines = keyLines(text)
    expect(lines.get('color')).toBe(2)
    expect(lines.get('color.action.primary')).toBe(4)
    expect(lines.get('list.a')).toBe(8)
  })

  it('copes with escapes, empty containers and bare values', () => {
    const lines = keyLines('{"a\\"b": {}, "c": [], "d": true, "e": null, "f": 1.5}')
    expect([...lines.keys()]).toEqual(['a"b', 'c', 'd', 'e', 'f'])
  })

  it('returns an empty map for nesting it will not follow', () => {
    expect(keyLines('['.repeat(100) + ']'.repeat(100)).size).toBe(0)
  })
})

describe('errorLine', () => {
  it('reads a position or a line from the parser message', () => {
    expect(errorLine('a\nb\nc', 'Unexpected token at position 4')).toBe(3)
    expect(errorLine('x', 'Bad JSON (line 7 column 2)')).toBe(7)
    expect(errorLine('x', 'no location')).toBeUndefined()
  })
})
