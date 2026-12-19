// Types for the names Nuxt and Nitro provide while the app is built. The module only needs these few.
declare module '#imports' {
  export const defineNuxtPlugin: (plugin: {
    name: string
    enforce?: 'pre' | 'post'
    setup: (nuxtApp: {
      vueApp: { provide: (key: symbol | string, value: unknown) => void }
      $colorMode?: { preference: string; value: string }
      hook: (name: string, fn: () => void) => void
    }) => unknown
  }) => unknown
  export const useHead: (input: Record<string, unknown>) => void
  export const useRequestEvent: () => { context: Record<string, unknown> } | undefined
  export const useState: <T>(key: string, init?: () => T) => { value: T }
  export const useRuntimeConfig: () => Record<string, unknown> & {
    public: Record<string, unknown>
  }
  export const useRoute: () => { path: string; matched: Array<{ path: string }> }
}
declare module '#platform-theme-hooks' {
  const hooks: import('../types.js').ThemeHooks
  export default hooks
}

interface ImportMeta {
  readonly server: boolean
  readonly client: boolean
}
