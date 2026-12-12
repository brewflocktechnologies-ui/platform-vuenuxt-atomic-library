import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import ui from '@nuxt/ui/vite'

export default defineConfig({
  plugins: [vue(), ui({ scanPackages: ['@brewflocktechnologies-ui/ui-kit'] })],
  // One copy of Nuxt UI and Vue, even when the kit resolves them from its own node_modules.
  resolve: { dedupe: ['vue', 'vue-router', '@nuxt/ui'] },
})
