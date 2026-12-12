/** Makes `window.matchMedia` answer `(min-width: Npx)` queries for a screen of the given width (jsdom has no layout). */
export function setViewport(width: number): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => {
      const min = /min-width:\s*(\d+)px/.exec(query)?.[1]
      return {
        media: query,
        matches: min ? width >= Number(min) : false,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
        onchange: null,
      }
    },
  })
}
