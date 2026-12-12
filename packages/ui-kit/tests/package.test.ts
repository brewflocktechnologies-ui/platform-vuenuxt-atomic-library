/* eslint-disable vue/one-component-per-file -- tests create small throwaway apps */
import { describe, expect, it } from 'vitest'
import { PlatformUIResolver, componentNames } from '../src/resolver'
import { components } from '../src/components'
import { PlatformUI, platformUiOptionsKey } from '../src'
import { createApp, inject } from 'vue'
import meta from '../src/components.meta.json'

describe('component registry', () => {
  it('lists the same components in the registry, the resolver and components.json', () => {
    const registry = Object.keys(components).sort()
    expect([...componentNames].sort()).toEqual(registry)
    expect(meta.map((m) => m.name).sort()).toEqual(registry)
  })

  it('resolves kit components for auto-import and ignores everything else', () => {
    const r = PlatformUIResolver()
    expect(r.resolve('PButton')).toEqual({
      name: 'PButton',
      from: '@brewflocktechnologies-ui/ui-kit',
    })
    expect(r.resolve('UButton')).toBeUndefined()
    expect(r.resolve('PNope')).toBeUndefined()
  })
})

describe('PlatformUI plugin', () => {
  it('provides options with defaults and registers components only when asked', () => {
    let seen: unknown
    const app = createApp({
      setup() {
        seen = inject(platformUiOptionsKey)
        return () => null
      },
    })
    app.use(PlatformUI, { locale: 'en-GB', timeZone: 'Europe/London' })
    app.mount(document.createElement('div'))
    expect(seen).toEqual({ locale: 'en-GB', timeZone: 'Europe/London', messages: {} })
    expect(app.component('PButton')).toBeUndefined()

    const global = createApp({ render: () => null })
    global.use(PlatformUI, { registerComponents: true })
    expect(global.component('PButton')).toBeDefined()
  })
})
