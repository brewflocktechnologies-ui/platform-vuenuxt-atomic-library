import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// Nuxt UI and Tailwind are wired in Step 03 (spike).
export default defineConfig({ plugins: [vue()] })
