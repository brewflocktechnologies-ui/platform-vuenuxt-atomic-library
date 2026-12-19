/**
 * Where each key of a JSON file starts, so a report can point at a line. The text must already have parsed.
 * Keys are joined with dots, for example `color.action.primary`. Returns an empty map for anything unusual.
 */
export function keyLines(text: string): Map<string, number> {
  const lines = new Map<string, number>()
  let i = 0
  let line = 1
  const path: string[] = []

  const skipSpace = () => {
    while (i < text.length && /\s/.test(text[i] as string)) {
      if (text[i] === '\n') line++
      i++
    }
  }
  const readString = (): string => {
    let s = ''
    i++
    while (i < text.length && text[i] !== '"') {
      if (text[i] === '\\') {
        s += text[i + 1] ?? ''
        i += 2
      } else s += text[i++]
    }
    i++
    return s
  }
  const readValue = (depth: number) => {
    if (depth > 64) throw new Error('too deep')
    skipSpace()
    const ch = text[i]
    if (ch === '{') {
      i++
      skipSpace()
      if (text[i] === '}') return void i++
      for (;;) {
        skipSpace()
        const startLine = line
        const key = readString()
        skipSpace()
        i++ // the colon
        path.push(key)
        lines.set(path.join('.'), startLine)
        readValue(depth + 1)
        path.pop()
        skipSpace()
        if (text[i] === ',') {
          i++
          continue
        }
        i++
        return
      }
    } else if (ch === '[') {
      i++
      skipSpace()
      if (text[i] === ']') return void i++
      for (;;) {
        readValue(depth + 1)
        skipSpace()
        if (text[i] === ',') {
          i++
          continue
        }
        i++
        return
      }
    } else if (ch === '"') readString()
    else while (i < text.length && !/[,}\]\s]/.test(text[i] as string)) i++
  }

  try {
    readValue(0)
  } catch {
    return new Map()
  }
  return lines
}

/** Line (1-based) of a JSON syntax error, read from the parser's message, or undefined. */
export function errorLine(text: string, message: string): number | undefined {
  const lineCol = /line (\d+) column (\d+)/.exec(message)
  if (lineCol) return Number(lineCol[1])
  const pos = /position (\d+)/.exec(message)
  if (pos) return text.slice(0, Number(pos[1])).split('\n').length
  return undefined
}
