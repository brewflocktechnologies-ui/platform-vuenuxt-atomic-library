/**
 * Does a new public signature only add to the old one?
 *
 * Adding a component widens `ComponentName`, the component name list and the message table. None of
 * that breaks a consumer, so it must not ask for a major release. Anything this module cannot show to
 * be an addition counts as breaking.
 */
import ts from 'typescript'

const printer = ts.createPrinter({ removeComments: true })

function parse(signature) {
  const text = signature.startsWith('type ') ? signature.slice('type '.length) : signature
  const source = ts.createSourceFile('api.ts', `type T = ${text};`, ts.ScriptTarget.ESNext, true)
  if (source.parseDiagnostics.length || source.statements.length !== 1) return undefined
  return { node: source.statements[0].type, source }
}

/** True when `after` is `before`, or `before` with more string or number literals, names or keys. */
export function isAdditive(before, after) {
  const a = parse(before)
  const b = parse(after)
  if (!a || !b) return before === after

  const textA = (n) => printer.printNode(ts.EmitHint.Unspecified, n, a.source)
  const textB = (n) => printer.printNode(ts.EmitHint.Unspecified, n, b.source)
  const unwrap = (n) => (ts.isParenthesizedTypeNode(n) ? unwrap(n.type) : n)
  const members = (n) => (ts.isUnionTypeNode(n) ? n.types.map(unwrap) : [n])
  const isLiteral = (n) =>
    ts.isLiteralTypeNode(n) && (ts.isStringLiteral(n.literal) || ts.isNumericLiteral(n.literal))
  const isReadonly = (m) => m.modifiers?.some((x) => x.kind === ts.SyntaxKind.ReadonlyKeyword)
  const pairwise = (x = [], y = []) => x.length === y.length && x.every((n, i) => covers(n, y[i]))

  function covers(oldNode, newNode) {
    const x = unwrap(oldNode)
    const y = unwrap(newNode)
    if (textA(x) === textB(y)) return true

    if (ts.isUnionTypeNode(x) || ts.isUnionTypeNode(y)) {
      const olds = members(x)
      const news = members(y)
      const used = new Set()
      for (const o of olds) {
        const match =
          news.find((n) => textA(o) === textB(n)) ??
          news.find((n) => !ts.isUnionTypeNode(o) && covers(o, n))
        if (!match) return false
        used.add(match)
      }
      return news.every((n) => used.has(n) || isLiteral(n))
    }

    if (ts.isTypeLiteralNode(x) && ts.isTypeLiteralNode(y)) return literalCovers(x, y)

    if (ts.isTupleTypeNode(x) && ts.isTupleTypeNode(y)) {
      // A list of names may gain names anywhere. Any other tuple is positional.
      if (x.elements.every(isLiteral) && y.elements.every(isLiteral)) {
        const names = new Set(y.elements.map(textB))
        return x.elements.every((e) => names.has(textA(e)))
      }
      return pairwise(x.elements, y.elements)
    }

    if (ts.isTypeOperatorNode(x) && ts.isTypeOperatorNode(y))
      return x.operator === y.operator && covers(x.type, y.type)

    if (ts.isArrayTypeNode(x) && ts.isArrayTypeNode(y)) return covers(x.elementType, y.elementType)

    if (ts.isTypeReferenceNode(x) && ts.isTypeReferenceNode(y))
      return textA(x.typeName) === textB(y.typeName) && pairwise(x.typeArguments, y.typeArguments)

    if (ts.isImportTypeNode(x) && ts.isImportTypeNode(y))
      return (
        textA(x.argument) === textB(y.argument) &&
        (x.qualifier ? textA(x.qualifier) : '') === (y.qualifier ? textB(y.qualifier) : '') &&
        pairwise(x.typeArguments, y.typeArguments)
      )

    if (ts.isFunctionTypeNode(x) && ts.isFunctionTypeNode(y)) {
      const extra = y.parameters.slice(x.parameters.length)
      return (
        (x.typeParameters ?? []).map(textA).join() === (y.typeParameters ?? []).map(textB).join() &&
        x.parameters.length <= y.parameters.length &&
        x.parameters.every((p, i) => {
          const q = y.parameters[i]
          return (
            !p.questionToken === !q.questionToken &&
            !p.dotDotDotToken === !q.dotDotDotToken &&
            covers(p.type, q.type)
          )
        }) &&
        extra.every((p) => p.questionToken || p.dotDotDotToken) &&
        covers(x.type, y.type)
      )
    }

    return false
  }

  function literalCovers(x, y) {
    const named = (m) => ts.isPropertySignature(m) && m.name && m.type
    const byName = new Map(y.members.filter(named).map((m) => [m.name.getText(b.source), m]))
    const kept = new Set()
    for (const m of x.members) {
      if (!named(m)) {
        const same = y.members.find((n) => textA(m) === textB(n))
        if (!same) return false
        kept.add(same)
        continue
      }
      const n = byName.get(m.name.getText(a.source))
      if (!n || !m.questionToken !== !n.questionToken || !covers(m.type, n.type)) return false
      kept.add(n)
    }
    // A new required, writable key would break code that builds this object itself.
    return y.members.every((n) => kept.has(n) || (named(n) && (n.questionToken || isReadonly(n))))
  }

  return covers(a.node, b.node)
}
