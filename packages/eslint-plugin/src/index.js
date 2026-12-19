import vueParser from 'vue-eslint-parser'
import tsParser from '@typescript-eslint/parser'
import atomicBoundaries from './rules/atomic-boundaries.js'
import deprecated from './rules/deprecated.js'
import exceptionFormat from './rules/exception-format.js'
import noArbitraryStyle from './rules/no-arbitrary-style.js'
import noHardcodedColor from './rules/no-hardcoded-color.js'
import noImitationHtml from './rules/no-imitation-html.js'
import noPaletteClasses from './rules/no-palette-classes.js'
import noRawNuxtUiImport from './rules/no-raw-nuxt-ui-import.js'
import noModuleReactiveState from './rules/no-module-reactive-state.js'
import noThemeOverride from './rules/no-theme-override.js'
import noUtheme from './rules/no-utheme.js'
import noUiProp from './rules/no-ui-prop.js'
import tokenUsage from './rules/token-usage.js'

const rules = {
  'atomic-boundaries': atomicBoundaries,
  deprecated,
  'exception-format': exceptionFormat,
  'no-arbitrary-style': noArbitraryStyle,
  'no-hardcoded-color': noHardcodedColor,
  'no-imitation-html': noImitationHtml,
  'no-module-reactive-state': noModuleReactiveState,
  'no-palette-classes': noPaletteClasses,
  'no-raw-nuxt-ui-import': noRawNuxtUiImport,
  'no-theme-override': noThemeOverride,
  'no-ui-prop': noUiProp,
  'no-utheme': noUtheme,
  'token-usage': tokenUsage,
}

const plugin = {
  meta: { name: '@brewflocktechnologies-ui/eslint-plugin-ds', version: '0.0.0' },
  rules,
  configs: {},
}

/** Parser setup so every rule works in .vue, .ts and .js files. */
const languageOptions = {
  parser: vueParser,
  parserOptions: {
    parser: tsParser,
    ecmaVersion: 'latest',
    sourceType: 'module',
    extraFileExtensions: ['.vue'],
  },
}

const files = ['**/*.{vue,ts,js,mjs}']

/** Rules shared by the kit and the app. */
const shared = {
  'ds/no-ui-prop': 'error',
  'ds/no-theme-override': 'error',
  'ds/no-palette-classes': 'error',
  'ds/no-hardcoded-color': 'error',
  'ds/no-arbitrary-style': 'error',
  'ds/no-imitation-html': 'warn',
  'ds/no-utheme': 'error',
  'ds/exception-format': 'error',
}

// For the kit repo: components wrap Nuxt UI, so importing it is expected. Token usage and layering are enforced.
plugin.configs.kit = [
  {
    name: 'ds/kit',
    files,
    plugins: { ds: plugin },
    languageOptions,
    rules: {
      ...shared,
      'ds/token-usage': 'error',
      'ds/atomic-boundaries': 'error',
      'ds/no-module-reactive-state': 'error',
    },
  },
]

// For the dashboard: no direct Nuxt UI imports (except bootstrap files) and no deprecated kit components.
plugin.configs.app = [
  {
    name: 'ds/app',
    files,
    plugins: { ds: plugin },
    languageOptions,
    rules: {
      ...shared,
      'ds/token-usage': 'error',
      'ds/no-raw-nuxt-ui-import': 'error',
      'ds/deprecated': 'error',
    },
  },
]

export default plugin
export { rules }
