import { dirname, relative, resolve, sep } from 'node:path'

/** Normalises a file path to forward slashes. */
export const norm = (p) => p.split(sep).join('/')

/**
 * Builds visitors that work in `.vue` templates and in plain script.
 * `templateVisitor` runs inside <template>, `scriptVisitor` runs on the script AST.
 */
export function compose(context, templateVisitor, scriptVisitor = {}) {
  const services = context.sourceCode.parserServices
  if (services && typeof services.defineTemplateBodyVisitor === 'function') {
    return services.defineTemplateBodyVisitor(templateVisitor, scriptVisitor)
  }
  return scriptVisitor
}

/** Text of every <style> block in a .vue file, with the VText node to report on. */
function styleTexts(context) {
  const df = context.sourceCode.parserServices?.getDocumentFragment?.()
  if (!df) return []
  const out = []
  for (const el of df.children) {
    if (el.type === 'VElement' && el.name === 'style') {
      for (const c of el.children) if (c.type === 'VText') out.push(c)
    }
  }
  return out
}

/**
 * A rule that checks every string the file contains: script strings, template literals,
 * static attribute values, expression strings in templates and <style> text.
 * `check(text)` returns a list of `{ messageId, data }` problems.
 */
export function createStringRule({ meta, check }) {
  return {
    meta,
    create(context) {
      const run = (node, text) => {
        if (typeof text !== 'string' || text.length === 0) return
        for (const p of check(text, context))
          context.report({ node, messageId: p.messageId, data: p.data })
      }
      const strings = {
        Literal(node) {
          if (typeof node.value === 'string') run(node, node.value)
        },
        TemplateElement(node) {
          run(node, node.value.cooked ?? node.value.raw)
        },
      }
      const templateVisitor = {
        ...strings,
        VLiteral(node) {
          run(node, node.value)
        },
      }
      const scriptVisitor = {
        ...strings,
        'Program:exit'() {
          for (const t of styleTexts(context)) run(t, t.value)
        },
      }
      return compose(context, templateVisitor, scriptVisitor)
    },
  }
}

const LAYERS = ['atoms', 'molecules', 'organisms', 'templates']

/** Atomic layer a file path belongs to (`src/atoms/Button/Button.vue` is `atoms`). */
export function layerOf(path) {
  const m = /\/(atoms|molecules|organisms|templates)\//.exec(`/${norm(path)}`)
  return m ? m[1] : undefined
}

export const layerRank = (layer) => LAYERS.indexOf(layer)

export function resolveRelative(fromFile, source) {
  return norm(relative(process.cwd(), resolve(dirname(fromFile), source)))
}
