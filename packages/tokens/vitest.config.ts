import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      thresholds: { statements: 81, branches: 81 },
      reporter: ['text-summary', 'json-summary', 'lcov'],
      include: ['src/**/*.ts', 'build/**/*.ts'],
      exclude: ['src/generated/**', '**/*.test.ts', '**/*.d.ts'],
    },
  },
})
