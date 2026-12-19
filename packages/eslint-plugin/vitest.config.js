import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      thresholds: { statements: 97, branches: 87 },
      reporter: ['text-summary', 'json-summary', 'lcov'],
      include: ['src/**/*.js'],
      exclude: ['**/*.test.js'],
    },
  },
})
