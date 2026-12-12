import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// Library build. The full per-component entries, types and style.css are added in Step 06.
export default defineConfig({
  plugins: [vue()],
  build: {
    lib: {
      entry: { index: 'src/index.ts', vite: 'src/vite.ts' },
      formats: ['es'],
    },
    cssCodeSplit: false,
    rollupOptions: {
      external: [
        /^vue($|\/)/,
        /^vue-router($|\/)/,
        /^@nuxt\/ui($|\/)/,
        /^tailwindcss($|\/)/,
        /^@vueuse\//,
        /^@brewflocktechnologies-ui\//,
        /^vite$/,
      ],
    },
  },
})
