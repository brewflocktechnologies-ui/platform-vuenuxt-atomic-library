const REF = /^\{([^{}]+)\}$/

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/** The path inside a `{reference}` string, or undefined when the value is not one. */
export function refPath(value: unknown): string | undefined {
  return typeof value === 'string' ? REF.exec(value)?.[1] : undefined
}

/** Every `{reference}` string found anywhere inside a value (composites included). */
export function collectRefs(value: unknown, into: string[] = []): string[] {
  const r = refPath(value)
  if (r) into.push(r)
  else if (Array.isArray(value)) value.forEach((v) => collectRefs(v, into))
  else if (isObject(value)) Object.values(value).forEach((v) => collectRefs(v, into))
  return into
}
