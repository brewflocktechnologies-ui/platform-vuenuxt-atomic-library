import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// Library build. The full per-component entries, types and style.css are added in Step 06.
export default defineConfig({
  plugins: [vue()],
  build: {
    lib: { entry: 'src/index.ts', formats: ['es'], fileName: 'index' },
    cssCodeSplit: false,
    rollupOptions: {
      external: [/^vue($|\/)/, /^vue-router($|\/)/, /^@nuxt\/ui($|\/)/, /^tailwindcss($|\/)/],
    },
  },
})
