import { converter } from 'culori'

const toOklch = converter('oklch')

export interface Curves {
  /** How many palettes the means were taken over. */
  palettes: number
  shades: string[]
  /** Mean OKLCH lightness at each shade. */
  l: number[]
  /** Mean OKLCH chroma at each shade. */
  c: number[]
}

type PaletteSet = Record<string, Record<string, { oklch: string }>>

const round = (n: number) => Math.round(n * 10000) / 10000

/** Mean lightness and chroma per shade over every palette that has all the shades. White and black are not palettes. */
export function computeCurves(palettes: PaletteSet, shades: readonly string[]): Curves {
  const used = Object.values(palettes).filter((p) => shades.every((s) => p[String(s)]))
  const l = shades.map(() => 0)
  const c = shades.map(() => 0)
  for (const p of used) {
    shades.forEach((s, i) => {
      const o = toOklch((p[String(s)] as { oklch: string }).oklch)
      l[i] = (l[i] as number) + (o?.l ?? 0)
      c[i] = (c[i] as number) + (o?.c ?? 0)
    })
  }
  return {
    palettes: used.length,
    shades: [...shades],
    l: l.map((v) => round(v / used.length)),
    c: c.map((v) => round(v / used.length)),
  }
}
