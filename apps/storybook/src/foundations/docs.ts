import docs from '@brewflocktechnologies-ui/ui-tokens/docs.json'

export interface TokenDoc {
  name: string
  cssVar?: string
  tier: 'primitive' | 'semantic' | 'chat' | 'component'
  type: string
  description?: string
  nuxtUi?: string
  aliasOf: string[]
  light: string | Record<string, string>
  dark: string | Record<string, string>
  hexLight?: string
  hexDark?: string
  alpha?: number
}

export const tokenDocs = docs as TokenDoc[]

/** Non-primitive tokens whose name starts with one of the prefixes. */
export function tokensWithPrefix(...prefixes: string[]): TokenDoc[] {
  return tokenDocs.filter(
    (t) =>
      t.tier !== 'primitive' && prefixes.some((p) => t.name === p || t.name.startsWith(`${p}.`)),
  )
}

export const display = (v: string | Record<string, string>): string =>
  typeof v === 'string' ? v : Object.values(v).join(' / ')

/** WCAG 2.x contrast ratio between two opaque #rrggbb colours. */
export function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const n = hex.replace('#', '').slice(0, 6)
    const [r, g, bl] = [0, 2, 4].map((i) => {
      const c = parseInt(n.slice(i, i + 2), 16) / 255
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    }) as [number, number, number]
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}
