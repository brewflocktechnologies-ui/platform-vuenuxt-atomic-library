import { Parser } from 'htmlparser2'
import { problem } from '../messages.js'
import type { Problem } from '../types.js'
import { ASSET_LIMITS } from './limits.js'

/** Elements that may stay. Everything else is removed with what is inside it. */
export const SVG_ELEMENTS: ReadonlySet<string> = new Set([
  'svg',
  'g',
  'path',
  'rect',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'defs',
  'linearGradient',
  'radialGradient',
  'stop',
  'clipPath',
  'mask',
  'title',
  'desc',
])

/** Attributes that may stay: geometry and paint. No `style`, `class` or `on*`. */
export const SVG_ATTRIBUTES: ReadonlySet<string> = new Set([
  'viewBox',
  'width',
  'height',
  'x',
  'y',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'x1',
  'y1',
  'x2',
  'y2',
  'fx',
  'fy',
  'd',
  'points',
  'transform',
  'id',
  'offset',
  'preserveAspectRatio',
  'fill',
  'fill-opacity',
  'fill-rule',
  'clip-rule',
  'opacity',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-miterlimit',
  'stroke-dasharray',
  'stroke-dashoffset',
  'stroke-opacity',
  'stop-color',
  'stop-opacity',
  'gradientUnits',
  'gradientTransform',
  'spreadMethod',
  'clip-path',
  'clipPathUnits',
  'mask',
  'maskUnits',
  'maskContentUnits',
  'href',
])

/** Elements that can run code, load something or change an attribute later. The file is refused, not cleaned. */
const DANGEROUS_ELEMENTS = new Set([
  'script',
  'foreignobject',
  'iframe',
  'object',
  'embed',
  'handler',
  'listener',
  'animate',
  'animatemotion',
  'animatetransform',
  'animatecolor',
  'set',
  'discard',
])

const SVG_NS = 'http://www.w3.org/2000/svg'
const ID = /^[A-Za-z_][\w.-]*$/
const BAD_VALUE =
  // eslint-disable-next-line no-control-regex -- control characters in an attribute value are what this refuses
  /javascript:|vbscript:|data:|expression\s*\(|@import|[<>&;{}\\\u0000-\u0008\u000b\u000c\u000e-\u001f]/i
const FRAGMENT = /^#[A-Za-z_][\w.-]*$/

export interface SvgResult {
  /** The re-written file: only allowed elements and attributes. Empty when the file was refused. */
  svg: string
  /** True when nothing dangerous was found. Harmless extras may still have been removed. */
  ok: boolean
  /** What was removed, for the report. */
  removed: string[]
  problems: Problem[]
}

interface Node {
  name: string
  attrs: Array<[string, string]>
  children: Array<Node | string>
}

const escapeText = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const escapeAttr = (s: string) => escapeText(s).replace(/"/g, '&quot;')

function write(node: Node): string {
  const attrs = node.attrs.map(([k, v]) => ` ${k}="${escapeAttr(v)}"`).join('')
  if (node.children.length === 0) return `<${node.name}${attrs}/>`
  const inner = node.children
    .map((c) => (typeof c === 'string' ? escapeText(c) : write(c)))
    .join('')
  return `<${node.name}${attrs}>${inner}</${node.name}>`
}

/** True when every `url(` in the value points at a fragment in the same file. */
const urlsAreLocal = (value: string) => {
  const found = value.match(/url\(/gi)?.length ?? 0
  const local = value.match(/url\(\s*#[A-Za-z_][\w.-]*\s*\)/gi)?.length ?? 0
  return found === local
}

/**
 * Cleans an SVG with an allow-list. What is stored is re-written from the parsed tree, so it is what was checked.
 * Code, external references, entities and event handlers refuse the file (`svg-forbidden`). Harmless features
 * the allow-list does not have (a `style` element, a `class`, an unknown attribute) are removed with a warning.
 */
export function sanitizeSvg(source: string, path?: string): SvgResult {
  const problems: Problem[] = []
  const removed = new Set<string>()
  const forbid = (reason: string) => problems.push(problem('svg-forbidden', { reason }, { path }))
  const refuse = (): SvgResult => ({ svg: '', ok: false, removed: [...removed], problems })

  if (/<!DOCTYPE|<!ENTITY|<!\[CDATA\[|<\?xml-stylesheet/i.test(source)) {
    forbid('it declares a DOCTYPE, an entity or a style sheet, which can pull in outside content')
    return refuse()
  }

  const root: Node = { name: '#root', attrs: [], children: [] }
  const stack: Node[] = [root]
  let skipDepth = 0
  let nodes = 0
  let rootCount = 0
  let tooMany = false
  let tooDeep = false

  const parser = new Parser(
    {
      onopentag(rawName, attribs) {
        // Whatever else happens to an element, one that can run code or carries a handler refuses the file.
        const lower = rawName.toLowerCase()
        const dangerous = DANGEROUS_ELEMENTS.has(lower)
        if (dangerous) forbid(`it has a <${rawName}> element`)
        for (const [name, raw] of Object.entries(attribs)) {
          if (name.toLowerCase().startsWith('on')) forbid(`it has an event handler (${name})`)
          else if (/^\s*(javascript|vbscript):/i.test(raw))
            forbid(`the ${name} attribute runs code`)
        }
        if (skipDepth > 0) {
          skipDepth++
          return
        }
        if (dangerous) {
          removed.add(`<${rawName}>`)
          skipDepth = 1
          return
        }
        if (!SVG_ELEMENTS.has(rawName)) {
          removed.add(`<${rawName}>`)
          skipDepth = 1
          return
        }
        if (stack.length === 1) {
          rootCount++
          if (rawName !== 'svg' || rootCount > 1) {
            forbid('the file must have one <svg> element at the top')
            skipDepth = 1
            return
          }
        }
        if (++nodes > ASSET_LIMITS.svg.maxNodes) {
          tooMany = true
          skipDepth = 1
          return
        }
        if (stack.length > ASSET_LIMITS.svg.maxDepth) {
          tooDeep = true
          skipDepth = 1
          return
        }
        const node: Node = { name: rawName, attrs: [], children: [] }
        for (const [name, raw] of Object.entries(attribs)) {
          const lowerName = name.toLowerCase()
          if (lowerName.startsWith('on')) {
            removed.add(name)
            continue
          }
          if (name === 'xmlns') continue // written again below
          if (!SVG_ATTRIBUTES.has(name) && name !== 'xlink:href') {
            removed.add(name)
            continue
          }
          if (byteLength(raw) > ASSET_LIMITS.svg.maxAttributeBytes) {
            forbid(
              `the ${name} attribute is longer than ${ASSET_LIMITS.svg.maxAttributeBytes / 1024} KB`,
            )
            continue
          }
          if (name === 'href' || name === 'xlink:href') {
            if (
              FRAGMENT.test(raw) &&
              (rawName === 'linearGradient' || rawName === 'radialGradient')
            ) {
              node.attrs.push(['href', raw])
            } else {
              if (/^\s*(javascript|data|vbscript):/i.test(raw))
                forbid(`it has a ${name} that runs code or embeds data`)
              removed.add(name)
            }
            continue
          }
          if (BAD_VALUE.test(raw)) {
            forbid(`the ${name} attribute holds something that is not a plain value`)
            removed.add(name)
            continue
          }
          if (/url\(/i.test(raw) && !urlsAreLocal(raw)) {
            forbid(`the ${name} attribute points outside the file`)
            removed.add(name)
            continue
          }
          if (name === 'id' && !ID.test(raw)) {
            removed.add(name)
            continue
          }
          node.attrs.push([name, raw])
        }
        if (rawName === 'svg') node.attrs.unshift(['xmlns', SVG_NS])
        ;(stack[stack.length - 1] as Node).children.push(node)
        stack.push(node)
      },
      onclosetag() {
        if (skipDepth > 0) {
          skipDepth--
          return
        }
        if (stack.length > 1) {
          const done = stack.pop() as Node
          if (done.name === 'title' || done.name === 'desc') {
            const text = done.children.join('').trim().replace(/\s+/g, ' ')
            done.children = text ? [text] : []
          }
        }
      },
      ontext(text) {
        if (skipDepth > 0 || stack.length < 2) return
        const top = stack[stack.length - 1] as Node
        if (top.name === 'title' || top.name === 'desc') top.children.push(text)
      },
    },
    { xmlMode: true, decodeEntities: true },
  )
  parser.write(source)
  parser.end()

  if (tooMany) forbid(`it has more than ${ASSET_LIMITS.svg.maxNodes} shapes`)
  if (tooDeep) forbid(`its shapes are nested more than ${ASSET_LIMITS.svg.maxDepth} levels deep`)
  const svgRoot = root.children.find((c): c is Node => typeof c !== 'string')
  if (!svgRoot) {
    if (!problems.length) forbid('it has no <svg> element')
    return refuse()
  }
  if (problems.length) return { ...refuse(), removed: [...removed] }

  for (const name of removed) problems.push(problem('svg-cleaned', { what: name }, { path }))
  return { svg: write(svgRoot), ok: true, removed: [...removed], problems }
}

function byteLength(s: string): number {
  return new TextEncoder().encode(s).length
}
