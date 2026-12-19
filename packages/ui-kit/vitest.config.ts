import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import ui from '@nuxt/ui/vite'

export default defineConfig({
  plugins: [vue(), ui()],
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.ts', 'src/**/*.test.ts'],
    exclude: ['tests/ssr/**', '**/node_modules/**'],
    setupFiles: ['tests/setup.ts'],
    server: { deps: { inline: [/@nuxt\/ui/] } },
    coverage: {
      provider: 'v8',
      thresholds: { statements: 94, branches: 88 },
      reporter: ['text-summary', 'json-summary', 'lcov'],
      include: ['src/**/*.{ts,vue}'],
      exclude: [
        'src/**/*.stories.ts',
        'src/**/*.test.ts',
        'src/**/*.d.ts',
        'src/**/index.ts',
        'src/components.meta.json',
      ],
    },
  },
})
