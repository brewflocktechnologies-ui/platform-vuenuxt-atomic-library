import { describe, expect, it } from 'vitest'
import { deprecatedFrom } from '../src/rules/deprecated.js'
import { ids, lint } from './lint.js'

const vue = (template, script = '', style = '') =>
  `<script setup lang="ts">${script}</script>\n<template>${template}</template>\n${style}`
const on = (rule, options) => ({ [`ds/${rule}`]: options ? ['error', options] : 'error' })

describe('ds/no-ui-prop', () => {
  const r = on('no-ui-prop')
  it('flags ui and :ui on U* and P* components', () => {
    expect(ids(lint(vue('<UButton :ui="{ base: 1 }" />'), 'a.vue', r))).toEqual(['ds/no-ui-prop'])
    expect(ids(lint(vue('<PInput ui="x" />'), 'a.vue', r))).toEqual(['ds/no-ui-prop'])
  })
  it('allows Nuxt UI props and native elements', () => {
    expect(lint(vue('<UButton color="primary" variant="soft" size="sm" />'), 'a.vue', r)).toEqual(
      [],
    )
    expect(lint(vue('<div ui="x" />'), 'a.vue', r)).toEqual([])
  })
})

describe('ds/no-palette-classes', () => {
  const r = on('no-palette-classes')
  it('flags palette classes in templates, script and variants', () => {
    expect(ids(lint(vue('<div class="bg-red-500" />'), 'a.vue', r))).toEqual([
      'ds/no-palette-classes',
    ])
    expect(ids(lint(vue("<div :class=\"cond ? 'text-slate-700' : ''\" />"), 'a.vue', r))).toEqual([
      'ds/no-palette-classes',
    ])
    expect(ids(lint('const c = `hover:bg-primary-500/50`', 'a.ts', r))).toEqual([
      'ds/no-palette-classes',
    ])
    expect(ids(lint('const c = "dark:border-neutral-800"', 'a.ts', r))).toEqual([
      'ds/no-palette-classes',
    ])
  })
  it('allows semantic utilities', () => {
    expect(
      lint(
        vue(
          '<div class="bg-elevated text-muted border-default bg-primary text-highlighted ring-accented" />',
        ),
        'a.vue',
        r,
      ),
    ).toEqual([])
  })
})

describe('ds/no-hardcoded-color', () => {
  const r = on('no-hardcoded-color')
  it('flags hex, rgb and oklch in script, template and style', () => {
    expect(ids(lint('const c = "#ff0000"', 'a.ts', r))).toEqual(['ds/no-hardcoded-color'])
    expect(ids(lint('const c = "rgb(0 0 0)"', 'a.ts', r))).toEqual(['ds/no-hardcoded-color'])
    expect(ids(lint(vue('<div style="color: #fff" />'), 'a.vue', r))).toEqual([
      'ds/no-hardcoded-color',
    ])
    expect(
      ids(lint(vue('<div />', '', '<style>.a { color: oklch(0.5 0.1 100); }</style>'), 'a.vue', r)),
    ).toEqual(['ds/no-hardcoded-color'])
  })
  it('allows tokens, Nuxt UI variables and ids', () => {
    expect(
      lint(
        vue(
          '<div />',
          '',
          '<style>.a { color: var(--p-color-text-muted); background: var(--ui-bg); }</style>',
        ),
        'a.vue',
        r,
      ),
    ).toEqual([])
    expect(lint('document.querySelector("#app"); const e = "&#123;"', 'a.ts', r)).toEqual([])
  })
})

describe('ds/no-arbitrary-style', () => {
  const r = on('no-arbitrary-style')
  it('flags custom shadow, radius and font', () => {
    expect(
      ids(
        lint(vue('<div class="shadow-[0_0_4px_red] rounded-[10px] font-[Inter]" />'), 'a.vue', r),
      ),
    ).toHaveLength(3)
  })
  it('allows Nuxt UI sizing utilities', () => {
    expect(lint(vue('<div class="rounded-md shadow-sm w-[200px]" />'), 'a.vue', r)).toEqual([])
  })
})

describe('ds/no-raw-nuxt-ui-import', () => {
  const r = on('no-raw-nuxt-ui-import')
  it('flags @nuxt/ui imports in app code', () => {
    expect(
      ids(lint('import UButton from "@nuxt/ui/components/Button.vue"', 'src/pages/Home.vue.ts', r)),
    ).toEqual(['ds/no-raw-nuxt-ui-import'])
  })
  it('allows the bootstrap files', () => {
    expect(lint('import ui from "@nuxt/ui/vue-plugin"', 'src/main.ts', r)).toEqual([])
    expect(lint('import ui from "@nuxt/ui/vite"', 'vite.config.ts', r)).toEqual([])
  })
})

describe('ds/no-theme-override', () => {
  const r = on('no-theme-override')
  it('flags component overrides in vite and app config', () => {
    expect(
      ids(
        lint(
          'export default { plugins: [ui({ ui: { button: { slots: {} } } })] }',
          'vite.config.ts',
          r,
        ),
      ),
    ).toEqual(['ds/no-theme-override'])
    expect(
      ids(lint('export default defineAppConfig({ ui: { input: {} } })', 'app.config.ts', r)),
    ).toEqual(['ds/no-theme-override'])
  })
  it('allows colours and ignores other files', () => {
    expect(
      lint('export default { ui: { colors: { primary: "blue" } } }', 'app.config.ts', r),
    ).toEqual([])
    expect(lint('const x = { ui: { button: {} } }', 'src/other.ts', r)).toEqual([])
  })
})

describe('ds/no-imitation-html', () => {
  const r = { 'ds/no-imitation-html': 'warn' }
  it('warns about styled native controls', () => {
    expect(ids(lint(vue('<button class="px-2">Go</button>'), 'a.vue', r))).toEqual([
      'ds/no-imitation-html',
    ])
  })
  it('allows unstyled native elements and kit components', () => {
    expect(
      lint(vue('<button type="submit">Go</button><PButton class="px-2" />'), 'a.vue', r),
    ).toEqual([])
  })
})

describe('ds/atomic-boundaries', () => {
  const r = on('atomic-boundaries')
  it('flags imports that go up a layer', () => {
    expect(
      ids(lint('import X from "../../molecules/Foo/Foo.vue"', 'src/atoms/Bar/Bar.ts', r)),
    ).toEqual(['ds/atomic-boundaries'])
    expect(
      ids(lint('export * from "../../templates/Shell"', 'src/organisms/List/index.ts', r)),
    ).toEqual(['ds/atomic-boundaries'])
  })
  it('allows same-layer and downward imports', () => {
    expect(lint('import X from "../Button/Button.vue"', 'src/atoms/Bar/Bar.ts', r)).toEqual([])
    expect(
      lint('import X from "../../atoms/Button/Button.vue"', 'src/molecules/Foo/Foo.ts', r),
    ).toEqual([])
  })
})

describe('ds/token-usage', () => {
  const r = on('token-usage', { tokens: ['--p-color-text-muted', '--p-owner-ai'] })
  it('flags unknown and primitive variables', () => {
    expect(
      ids(
        lint(
          vue('<div />', '', '<style>.a { color: var(--p-color-slate-500); }</style>'),
          'a.vue',
          r,
        ),
      ),
    ).toEqual(['ds/token-usage'])
    expect(ids(lint('const s = "var(--p-nope)"', 'a.ts', r))).toEqual(['ds/token-usage'])
  })
  it('allows known tokens and Nuxt UI variables', () => {
    expect(
      lint(
        vue('<div style="color: var(--p-color-text-muted); border-color: var(--ui-border)" />'),
        'a.vue',
        r,
      ),
    ).toEqual([])
  })
})

describe('ds/token-usage with the real token list', () => {
  it('accepts real tokens from the built docs.json', () => {
    const r = on('token-usage')
    expect(
      lint(
        'const a = "var(--p-owner-ai) var(--p-text-body-font-size) var(--p-conversation-row-height)"',
        'a.ts',
        r,
      ),
    ).toEqual([])
    expect(ids(lint('const a = "var(--p-color-green-500)"', 'a.ts', r))).toEqual(['ds/token-usage'])
  })
})

describe('ds/deprecated', () => {
  it('flags deprecated components', () => {
    const r = on('deprecated', { components: { POldBadge: 'PBadge' } })
    expect(ids(lint(vue('<POldBadge />'), 'a.vue', r))).toEqual(['ds/deprecated'])
    expect(lint(vue('<PBadge />'), 'a.vue', r)).toEqual([])
  })
})

describe('ds/deprecated functions', () => {
  const r = on('deprecated', { components: {} })
  const KIT = '@brewflocktechnologies-ui/ui-kit'
  it('flags the three theme functions of 0.2.x where they are imported', () => {
    for (const name of ['applyTenantTheme', 'clearTenantTheme', 'useTenantTheme'])
      expect(ids(lint(`import { ${name} } from '${KIT}'`, 'a.ts', r)), name).toEqual([
        'ds/deprecated',
      ])
  })
  it('flags them in a .vue script too, and names the replacement', () => {
    const out = lint(vue('<p />', `import { useTenantTheme } from '${KIT}'`), 'a.vue', r)
    expect(out.map((m) => m.message)).toEqual([
      'useTenantTheme() is deprecated. Instead, useTheme().',
    ])
  })
  it('flags each deprecated name of one import, and not the others', () => {
    const out = lint(
      `import { applyTenantTheme, useTheme, clearTenantTheme } from '${KIT}'`,
      'a.ts',
      r,
    )
    expect(out).toHaveLength(2)
  })
  it('leaves the same names from another package, and namespace imports, alone', () => {
    expect(lint(`import { applyTenantTheme } from './mine'`, 'a.ts', r)).toEqual([])
    expect(lint(`import * as kit from '${KIT}'`, 'a.ts', r)).toEqual([])
    expect(lint(`import { useTheme, PButton } from '${KIT}'`, 'a.ts', r)).toEqual([])
  })
  it('takes its own list from the options', () => {
    const own = on('deprecated', { components: {}, functions: { oldThing: 'newThing()' } })
    expect(ids(lint(`import { oldThing } from '${KIT}'`, 'a.ts', own))).toEqual(['ds/deprecated'])
    expect(lint(`import { applyTenantTheme } from '${KIT}'`, 'a.ts', own)).toEqual([])
  })
})

describe('ds/deprecated from components.json', () => {
  it('lists deprecated components with their replacement', () => {
    const doc = {
      components: [
        { name: 'PBadge', lifecycle: 'stable' },
        { name: 'POldBadge', lifecycle: 'deprecated', replacedBy: 'PBadge' },
        { name: 'POldThing', lifecycle: 'deprecated' },
      ],
    }
    expect(deprecatedFrom(doc)).toEqual({ POldBadge: 'PBadge', POldThing: 'its replacement' })
    expect(deprecatedFrom({})).toEqual({})
  })

  it('flags a component the kit has deprecated', () => {
    const r = on('deprecated', {
      components: deprecatedFrom({
        components: [{ name: 'POldBadge', lifecycle: 'deprecated', replacedBy: 'PBadge' }],
      }),
    })
    expect(lint(vue('<POldBadge />'), 'a.vue', r)[0].message).toBe(
      '<POldBadge> is deprecated. Use <PBadge> instead.',
    )
  })
})

describe('ds/exception-format', () => {
  const r = { 'ds/exception-format': 'error', 'ds/no-ui-prop': 'error' }
  it('requires an issue and reason when disabling a ds rule', () => {
    const bad = vue('<!-- eslint-disable-next-line ds/no-ui-prop -->\n<UButton :ui="{}" />')
    expect(ids(lint(bad, 'a.vue', r))).toContain('ds/exception-format')
    const badScript = '// eslint-disable-next-line ds/no-palette-classes\nconst a = 1'
    expect(ids(lint(badScript, 'a.ts', r))).toContain('ds/exception-format')
  })
  it('accepts a documented exception', () => {
    const ok =
      '// eslint-disable-next-line ds/no-palette-classes -- ds-exception: #42 legacy chart colours\nconst a = 1'
    expect(lint(ok, 'a.ts', r)).toEqual([])
  })
  it('ignores disabling non-ds rules', () => {
    expect(lint('// eslint-disable-next-line no-console\nconst a = 1', 'a.ts', r)).toEqual([])
  })
})
