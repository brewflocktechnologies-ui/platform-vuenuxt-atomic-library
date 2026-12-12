const warned = new Set<string>()

/**
 * Call at the top of a deprecated component's setup. In development it warns once, naming the replacement and
 * the version in which the component will be removed. In production it does nothing.
 *
 * A component stays deprecated for at least one minor release and 30 days before it is removed in the next major.
 */
export function deprecate(component: string, replacement: string, removedIn?: string): void {
  if (!import.meta.env?.DEV || warned.has(component)) return
  warned.add(component)
  console.warn(
    `[platform-ui] <${component}> is deprecated. Use <${replacement}> instead.${removedIn ? ` It will be removed in ${removedIn}.` : ''}`,
  )
}

/** Test helper. */
export function resetDeprecations(): void {
  warned.clear()
}
