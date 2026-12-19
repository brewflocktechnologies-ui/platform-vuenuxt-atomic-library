import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      thresholds: {
        statements: 81,
        branches: 81,
        // The logic that judges a tenant's colours is held to the engine's standard.
        'src/contrast/**': { statements: 90, branches: 90 },
        'src/theme/**': { statements: 90, branches: 90 },
      },
      reporter: ['text-summary', 'json-summary', 'lcov'],
      include: ['src/**/*.ts', 'build/**/*.ts'],
      exclude: ['src/generated/**', '**/*.test.ts', '**/*.d.ts'],
    },
  },
})
