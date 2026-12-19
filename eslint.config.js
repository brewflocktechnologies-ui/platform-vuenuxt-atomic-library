import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import pluginVue from 'eslint-plugin-vue'
import vueA11y from 'eslint-plugin-vuejs-accessibility'
import prettier from 'eslint-config-prettier'
import globals from 'globals'
import ds from '@brewflocktechnologies-ui/eslint-plugin-ds'

const scope = (configs, files) => configs.map((c) => ({ ...c, files }))

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      '**/storybook-static/**',
      '**/.artifacts/**',
      '**/coverage/**',
      // The fixture app's build output and the files its tests make.
      'apps/nuxt-fixture/{.nuxt,.output,.data,themes-data,test-results}/**',
      'packages/tokens/src/generated/**',
      'apps/storybook/src/generated/**',
      '**/auto-imports.d.ts',
      '**/components.d.ts',
      'packages/eslint-plugin/tests/fixtures/**',
      'plan/**',
      '.changeset/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  ...vueA11y.configs['flat/recommended'],
  {
    files: ['**/*.vue'],
    languageOptions: { parserOptions: { parser: tseslint.parser } },
  },
  {
    rules: {
      'vue/multi-word-component-names': 'off',
    },
  },
  {
    files: [
      'packages/eslint-plugin/**/*.js',
      'packages/*/bin/*.js',
      'packages/tokens/**/*.ts',
      '**/*.config.{js,ts}',
      'scripts/**',
      'tools/**',
    ],
    languageOptions: { globals: globals.node },
  },
  // Guardrails: the kit and Storybook (which renders raw Nuxt UI as the parity reference) may import Nuxt UI but
  // never style around it; apps only use kit components.
  ...scope(ds.configs.kit, [
    'packages/ui-kit/src/**/*.{vue,ts}',
    'apps/storybook/{src,.storybook}/**/*.{vue,ts}',
  ]),
  ...scope(ds.configs.app, [
    'apps/playground/src/**/*.{vue,ts}',
    'apps/nuxt-fixture/app/**/*.{vue,ts}',
    'scripts/consumer-app/src/**/*.{vue,ts}',
  ]),
  // This app exists to prove that the 0.2.x seed calls still work from the packed kit (docs/migration-theme-v2.md).
  // Remove this block, and the calls, when they are removed in the next major version.
  {
    files: ['scripts/consumer-app/src/**/*.{vue,ts}'],
    rules: { 'ds/deprecated': 'off' },
  },
  // The fixture is a Nuxt app: Nuxt auto-imports its own composables and the module's.
  {
    files: ['apps/nuxt-fixture/app/**/*.{vue,ts}'],
    languageOptions: {
      globals: {
        useAsyncData: 'readonly',
        useThemeAssets: 'readonly',
        useRenderedTheme: 'readonly',
        defineNuxtPlugin: 'readonly',
      },
    },
  },
  prettier,
)
