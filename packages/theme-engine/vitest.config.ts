import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const tokens = (path: string) => fileURLToPath(new URL(`../tokens/src/${path}`, import.meta.url))

export default defineConfig({
  resolve: {
    // Test against the token sources, so the engine and the tokens are checked together without a build.
    alias: [
      { find: '@brewflocktechnologies-ui/ui-tokens/theme', replacement: tokens('theme/index.ts') },
      {
        find: '@brewflocktechnologies-ui/ui-tokens/contrast',
        replacement: tokens('contrast/index.ts'),
      },
      { find: '@brewflocktechnologies-ui/ui-tokens/dtcg', replacement: tokens('dtcg/index.ts') },
      { find: '@brewflocktechnologies-ui/ui-tokens', replacement: tokens('index.ts') },
    ],
  },
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'json-summary', 'lcov'],
      include: ['src/**/*.ts'],
      exclude: ['**/*.test.ts', '**/*.d.ts', 'src/generated/**'],
      // Plan 2 decision D12: the engine starts at 90% and never goes down.
      thresholds: { statements: 90, branches: 90 },
    },
  },
})
