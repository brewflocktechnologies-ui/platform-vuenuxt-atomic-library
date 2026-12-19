import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import ui from '@nuxt/ui/vite'

// Server rendering in plain Node: no document and no window.
export default defineConfig({
  plugins: [vue(), ui({ scanPackages: ['@brewflocktechnologies-ui/ui-kit'] })],
  resolve: { dedupe: ['vue', 'vue-router', '@nuxt/ui'] },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    server: { deps: { inline: [/@nuxt\/ui/, /@brewflocktechnologies-ui/] } },
  },
})
