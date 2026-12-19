import { describe, expect, it } from 'vitest'
import themeModule, { DEFAULTS, MODULE_NAME } from '../src/module'

describe('nuxt theme module (shell)', () => {
  it('declares its name, config key and the Nuxt versions it supports', async () => {
    const meta = await themeModule.getMeta?.()
    expect(meta).toMatchObject({
      name: MODULE_NAME,
      configKey: 'platformTheme',
      compatibility: { nuxt: '^4.0.0' },
    })
  })

  it('has safe defaults', () => {
    expect(DEFAULTS).toEqual({ modeCookie: 'p-mode', assetsBase: '/themes' })
  })
})
