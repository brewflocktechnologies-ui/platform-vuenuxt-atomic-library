import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import ui from '@nuxt/ui/vite'
import { fileURLToPath } from 'node:url'

// Server rendering in plain Node: no document and no window.
export default defineConfig({
  plugins: [vue(), ui({ scanPackages: ['@brewflocktechnologies-ui/ui-kit'] })],
  resolve: {
    dedupe: ['vue', 'vue-router', '@nuxt/ui'],
    alias: {
      '@brewflocktechnologies-ui/theme-engine/ai-eval': fileURLToPath(
        new URL('../../packages/theme-engine/ai-eval', import.meta.url),
      ),
      '@brewflocktechnologies-ui/theme-engine': fileURLToPath(
        new URL('../../packages/theme-engine/src/index.ts', import.meta.url),
      ),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    server: { deps: { inline: [/@nuxt\/ui/, /@brewflocktechnologies-ui/] } },
  },
})
