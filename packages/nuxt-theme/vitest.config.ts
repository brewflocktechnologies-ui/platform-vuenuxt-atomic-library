import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'json-summary', 'lcov'],
      include: ['src/**/*.ts'],
      // src/runtime/** runs inside Nuxt and Nitro. The fixture app's isolation, browser and security specs
      // cover it in a real server; it is not counted here.
      exclude: ['**/*.test.ts', '**/*.d.ts', 'src/runtime/**'],
      thresholds: { statements: 90, branches: 90 },
    },
  },
})
