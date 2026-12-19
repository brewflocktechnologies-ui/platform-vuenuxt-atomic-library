import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'json-summary', 'lcov'],
      include: ['src/**/*.ts'],
      exclude: ['**/*.test.ts', '**/*.d.ts'],
      // Plan 2 decision D12: the engine starts at 90% and never goes down.
      thresholds: { statements: 90, branches: 90 },
    },
  },
})
