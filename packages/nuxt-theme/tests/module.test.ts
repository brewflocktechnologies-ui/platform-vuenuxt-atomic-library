import { beforeEach, describe, expect, it, vi } from 'vitest'

// The module's `setup` is run against a small stand-in for Nuxt: what it registers is what we check. The real
// thing is exercised by the fixture app.
const kit = vi.hoisted(() => ({
  addImports: vi.fn(),
  addPlugin: vi.fn(),
  addServerHandler: vi.fn(),
  addServerPlugin: vi.fn(),
  warn: vi.fn(),
  resolvePath: vi.fn(async () => '/nonexistent/dist/index.js'),
}))
vi.mock('@nuxt/kit', () => ({
  addImports: kit.addImports,
  addPlugin: kit.addPlugin,
  addServerHandler: kit.addServerHandler,
  addServerPlugin: kit.addServerPlugin,
  resolvePath: kit.resolvePath,
  useLogger: () => ({ warn: kit.warn }),
  createResolver: () => ({ resolve: (p: string) => `/pkg/${p.replace('./', '')}` }),
  defineNuxtModule: (def: {
    meta: unknown
    defaults: unknown
    setup: (o: unknown, n: unknown) => unknown
  }) => ({
    getMeta: async () => def.meta,
    getOptions: async () => def.defaults,
    setup: def.setup,
  }),
}))

import themeModule, { DEFAULTS, MODULE_NAME } from '../src/module'
import { defineThemeHooks } from '../src/hooks'

type Hook = (arg?: unknown) => void
function fakeNuxt(options: Record<string, unknown> = {}) {
  const hooks: Record<string, Hook> = {}
  return {
    hooks,
    nuxt: {
      options: { runtimeConfig: {}, ...options },
      hook: (name: string, fn: Hook) => {
        hooks[name] = fn
      },
    },
  }
}
const run = async (options: Partial<typeof DEFAULTS> & { hooks?: string }, nuxt: unknown) =>
  (themeModule as unknown as { setup: (o: unknown, n: unknown) => Promise<void> }).setup(
    { ...DEFAULTS, ...options },
    nuxt,
  )

beforeEach(() => vi.clearAllMocks())

describe('nuxt theme module', () => {
  it('declares its name, config key and the Nuxt versions it supports', async () => {
    expect(await themeModule.getMeta?.()).toMatchObject({
      name: MODULE_NAME,
      configKey: 'platformTheme',
      compatibility: { nuxt: '^4.0.0' },
    })
  })

  it('has safe defaults: a cookie for the mode, an assets path, and no policy', () => {
    expect(DEFAULTS).toEqual({
      modeCookie: 'p-mode',
      assetsBase: '/_theme',
      cspNonce: false,
      csp: '',
      eventSalt: '',
      readTimeoutMs: 2000,
      vitals: { endpoint: '' },
    })
  })

  it('hands back the hooks it is given', () => {
    const hooks = {
      resolveTenant: () => null,
      themeSource: { getPointer: async () => null, getArtifact: async () => null },
    }
    expect(defineThemeHooks(hooks)).toBe(hooks)
  })
})

describe('setup', () => {
  it('registers the server plugin, the files handler, the app plugin and the composables', async () => {
    const { nuxt } = fakeNuxt()
    await run({}, nuxt)
    expect(kit.addServerPlugin).toHaveBeenCalledWith('/pkg/runtime/server/plugin')
    expect(kit.addServerHandler).toHaveBeenCalledWith({
      route: '/_theme/**',
      handler: '/pkg/runtime/server/files',
    })
    expect(kit.addPlugin).toHaveBeenCalledWith({ src: '/pkg/runtime/plugin', mode: 'all' })
    expect(kit.addImports.mock.calls[0]![0].map((i: { name: string }) => i.name)).toEqual([
      'useThemeAssets',
      'useRenderedTheme',
    ])
  })

  it('puts the colour mode in the cookie, without the transition style that a strict policy blocks', async () => {
    const { nuxt } = fakeNuxt()
    await run({ modeCookie: 'my-mode' }, nuxt)
    expect((nuxt.options as Record<string, unknown>).colorMode).toEqual({
      storage: 'cookie',
      storageKey: 'my-mode',
      disableTransition: false,
    })
  })

  it("keeps the app's own colour mode choices", async () => {
    const { nuxt } = fakeNuxt({ colorMode: { storage: 'localStorage', disableTransition: true } })
    await run({}, nuxt)
    expect((nuxt.options as Record<string, unknown>).colorMode).toMatchObject({
      storage: 'localStorage',
      disableTransition: true,
    })
  })

  it('gives the runtime its settings, and turns the nonce on when the policy has a placeholder', async () => {
    const a = fakeNuxt()
    await run({}, a.nuxt)
    expect(a.nuxt.options.runtimeConfig).toMatchObject({
      platformTheme: { modeCookie: 'p-mode', assetsBase: '/_theme', cspNonce: false, csp: '' },
    })
    const b = fakeNuxt()
    await run({ csp: "script-src 'nonce-{nonce}'" }, b.nuxt)
    expect(b.nuxt.options.runtimeConfig).toMatchObject({ platformTheme: { cspNonce: true } })
    const c = fakeNuxt()
    await run({ cspNonce: true }, c.nuxt)
    expect(c.nuxt.options.runtimeConfig).toMatchObject({ platformTheme: { cspNonce: true } })
  })

  it('points the hooks alias at the app file, or at the baseline-only stub', async () => {
    const withHooks = fakeNuxt()
    await run({ hooks: '~~/server/theme-hooks' }, withHooks.nuxt)
    const nitro: { alias?: Record<string, string> } = { alias: { other: 'x' } }
    withHooks.hooks['nitro:config']!(nitro)
    expect(nitro.alias).toEqual({ other: 'x', '#platform-theme-hooks': '~~/server/theme-hooks' })

    const without = fakeNuxt()
    await run({}, without.nuxt)
    const bare: { alias?: Record<string, string> } = {}
    without.hooks['nitro:config']!(bare)
    expect(bare.alias).toEqual({ '#platform-theme-hooks': '/pkg/runtime/server/no-hooks' })
  })

  it.each(['themes', '/a//b', '/a/../b', '/a b', '/_theme/', ''])(
    'refuses the assets path %j',
    async (assetsBase) => {
      await expect(run({ assetsBase }, fakeNuxt().nuxt)).rejects.toThrow(/assetsBase/)
    },
  )

  it.each(['', 'a;b', 'a b', 'x'.repeat(41), 'a=b'])(
    'refuses the cookie name %j',
    async (modeCookie) => {
      await expect(run({ modeCookie }, fakeNuxt().nuxt)).rejects.toThrow(/modeCookie/)
    },
  )

  it('warns when another module has taken the colour mode away from the cookie', async () => {
    const ok = fakeNuxt()
    await run({}, ok.nuxt)
    ok.hooks['modules:done']!()
    expect(kit.warn).not.toHaveBeenCalled()

    const bad = fakeNuxt()
    await run({}, bad.nuxt)
    ;(bad.nuxt.options as Record<string, unknown>).colorMode = { storage: 'localStorage' }
    bad.hooks['modules:done']!()
    expect(kit.warn).toHaveBeenCalledOnce()
    expect(kit.warn.mock.calls[0]![0]).toContain('before @nuxt/ui')
  })

  describe('web-vitals helper', () => {
    const pluginSources = () => kit.addPlugin.mock.calls.map((c) => (c[0] as { src: string }).src)

    it('is off by default: no plugin, nothing in the public settings', async () => {
      const f = fakeNuxt()
      await run({}, f.nuxt)
      expect(pluginSources().some((s) => s.includes('vitals'))).toBe(false)
      expect((f.nuxt.options.runtimeConfig as Record<string, unknown>).public).toBeUndefined()
    })

    it('is added, with the address, when the app gives one', async () => {
      const f = fakeNuxt()
      await run({ vitals: { endpoint: '/api/vitals' } }, f.nuxt)
      expect(pluginSources().some((s) => s.includes('vitals'))).toBe(true)
      const rc = f.nuxt.options.runtimeConfig as {
        public: { platformThemeVitals: { endpoint: string } }
        platformTheme: { vitals: boolean }
      }
      expect(rc.public.platformThemeVitals.endpoint).toBe('/api/vitals')
      expect(rc.platformTheme.vitals).toBe(true)
    })

    it.each(['javascript:alert(1)', 'http://x.test/v', '//evil.test/v', 'vitals'])(
      'refuses the address %s',
      async (endpoint) => {
        await expect(run({ vitals: { endpoint } }, fakeNuxt().nuxt)).rejects.toThrow(
          /vitals\.endpoint/,
        )
      },
    )
  })
})
