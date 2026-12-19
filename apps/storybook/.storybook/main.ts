import type { StorybookConfig } from '@storybook/vue3-vite'
import { fileURLToPath } from 'node:url'
import { mergeConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import ui from '@nuxt/ui/vite'

const kitSrc = fileURLToPath(new URL('../../../packages/ui-kit/src/index.ts', import.meta.url))

const engine = (path: string) =>
  fileURLToPath(new URL(`../../../packages/theme-engine/${path}`, import.meta.url))

const config: StorybookConfig = {
  framework: '@storybook/vue3-vite',
  stories: [
    '../src/**/*.mdx',
    '../src/**/*.stories.ts',
    '../../../packages/ui-kit/src/**/*.stories.ts',
    '../../../packages/ui-kit/src/**/*.mdx',
  ],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  typescript: { check: false },
  viteFinal: (base) =>
    mergeConfig(base, {
      // Colour mode is driven by the toolbar, not by Nuxt UI's own colour-mode plugin.
      plugins: [vue(), ui({ colorMode: false })],
      resolve: {
        // Stories exercise the kit source, so no build is needed first.
        alias: {
          '@brewflocktechnologies-ui/ui-kit': kitSrc,
          // The theme review story runs the engine's own code in the page, from source.
          '@brewflocktechnologies-ui/theme-engine/ai-eval': engine('ai-eval'),
          '@brewflocktechnologies-ui/theme-engine': engine('src/index.ts'),
        },
        dedupe: ['vue', 'vue-router', '@nuxt/ui'],
      },
    }),
}

export default config
