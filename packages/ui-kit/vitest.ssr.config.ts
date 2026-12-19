import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import ui from '@nuxt/ui/vite'

/**
 * Server rendering in plain Node, with no document and no window. Kept apart from the browser tests (and from
 * coverage) because Vue compiles a component differently for a server, which would count the same file twice.
 */
export default defineConfig({
  plugins: [vue(), ui()],
  test: {
    environment: 'node',
    include: ['tests/ssr/**/*.test.ts'],
    server: { deps: { inline: [/@nuxt\/ui/] } },
  },
})
