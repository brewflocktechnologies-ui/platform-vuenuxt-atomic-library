import { formatHex, formatHex8, parse } from 'culori'

export interface ColorValue {
  colorSpace: string
  components: [number, number, number]
  alpha?: number
  hex?: string
}

export function isColorValue(v: unknown): v is ColorValue {
  return (
    typeof v === 'object' &&
    v !== null &&
    typeof (v as ColorValue).colorSpace === 'string' &&
    Array.isArray((v as ColorValue).components) &&
    (v as ColorValue).components.length === 3
  )
}

interface DimensionValue {
  value: number
  unit: string
}

function isDimension(v: unknown): v is DimensionValue {
  return typeof v === 'object' && v !== null && 'value' in v && 'unit' in v
}

const num = (n: number) => String(Number(n.toFixed(4)))

/** CSS colour string for a DTCG 2025.10 colour object. */
export function colorToCss(c: ColorValue): string {
  const [a, b, d] = c.components
  const alpha = c.alpha !== undefined && c.alpha < 1 ? ` / ${num(c.alpha)}` : ''
  if (c.colorSpace === 'oklch') return `oklch(${num(a)} ${num(b)} ${num(d)}${alpha})`
  if (c.colorSpace === 'srgb') {
    return `rgb(${num(a * 255)} ${num(b * 255)} ${num(d * 255)}${alpha})`
  }
  throw new Error(`Unsupported colour space: ${c.colorSpace}`)
}

/** sRGB hex fallback (hex8 when the colour is translucent). */
export function colorToHex(c: ColorValue): string {
  const css = colorToCss(c)
  const parsed = parse(css)
  if (!parsed) throw new Error(`Cannot parse ${css}`)
  return c.alpha !== undefined && c.alpha < 1 ? formatHex8(parsed) : formatHex(parsed)
}

const GENERIC_FAMILIES = new Set([
  'ui-sans-serif',
  'system-ui',
  'sans-serif',
  'serif',
  'monospace',
  'ui-monospace',
])

export function fontFamilyToCss(v: unknown): string {
  const list = Array.isArray(v) ? v : [v]
  return list
    .map((f) => String(f))
    .map((f) => (GENERIC_FAMILIES.has(f) || /^[a-z-]+$/i.test(f) ? f : `"${f}"`))
    .join(', ')
}

/** CSS string for a fully resolved, non-composite token value of the given DTCG type. */
export function valueToCss(type: string, value: unknown): string {
  switch (type) {
    case 'color':
      if (!isColorValue(value)) throw new Error('Invalid colour value')
      return colorToCss(value)
    case 'dimension':
    case 'duration':
      if (!isDimension(value)) throw new Error(`Invalid ${type} value`)
      return `${num(value.value)}${value.unit}`
    case 'number':
    case 'fontWeight':
      return String(value)
    case 'fontFamily':
      return fontFamilyToCss(value)
    case 'cubicBezier':
      return `cubic-bezier(${(value as number[]).map(num).join(', ')})`
    case 'shadow': {
      const layers = Array.isArray(value) ? value : [value]
      return layers
        .map((s) => {
          const sh = s as Record<string, unknown>
          return [
            valueToCss('dimension', sh.offsetX),
            valueToCss('dimension', sh.offsetY),
            valueToCss('dimension', sh.blur),
            valueToCss('dimension', sh.spread),
            valueToCss('color', sh.color),
          ].join(' ')
        })
        .join(', ')
    }
    default:
      throw new Error(`Unsupported token type: ${type}`)
  }
}

export const TYPOGRAPHY_FIELDS = [
  'fontFamily',
  'fontSize',
  'fontWeight',
  'lineHeight',
  'letterSpacing',
] as const

export const TYPOGRAPHY_FIELD_TYPE: Record<(typeof TYPOGRAPHY_FIELDS)[number], string> = {
  fontFamily: 'fontFamily',
  fontSize: 'dimension',
  fontWeight: 'fontWeight',
  lineHeight: 'number',
  letterSpacing: 'dimension',
}

export const TYPOGRAPHY_CSS_SUFFIX: Record<(typeof TYPOGRAPHY_FIELDS)[number], string> = {
  fontFamily: 'font-family',
  fontSize: 'font-size',
  fontWeight: 'font-weight',
  lineHeight: 'line-height',
  letterSpacing: 'letter-spacing',
}
