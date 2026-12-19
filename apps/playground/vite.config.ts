import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import ui from '@nuxt/ui/vite'
import { fileURLToPath } from 'node:url'
import { platformThemeBootstrap } from '@brewflocktechnologies-ui/ui-kit/vite'

export default defineConfig({
  plugins: [
    vue(),
    ui({ scanPackages: ['@brewflocktechnologies-ui/ui-kit'] }),
    // Applies the cached tenant colours, colour mode and density before first paint.
    platformThemeBootstrap(),
  ],
  // One copy of Nuxt UI and Vue, even when the kit resolves them from its own node_modules.
  resolve: {
    dedupe: ['vue', 'vue-router', '@nuxt/ui'],
    // The review screen runs the engine's own code in the page, from source, so no build is needed first.
    alias: {
      '@brewflocktechnologies-ui/theme-engine/ai-eval': fileURLToPath(
        new URL('../../packages/theme-engine/ai-eval', import.meta.url),
      ),
      '@brewflocktechnologies-ui/theme-engine': fileURLToPath(
        new URL('../../packages/theme-engine/src/index.ts', import.meta.url),
      ),
    },
  },
})
