import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'

const root = fileURLToPath(new URL('.', import.meta.url))
const src = (p: string) => join(root, 'src', p)

/** One entry per component (`atoms/Button/index.ts`), so an app bundles only what it imports. */
function componentEntries(): Record<string, string> {
  const entries: Record<string, string> = {}
  for (const layer of ['atoms', 'molecules', 'organisms', 'templates']) {
    const dir = src(layer)
    if (!existsSync(dir)) continue
    for (const name of readdirSync(dir)) {
      const index = join(dir, name, 'index.ts')
      if (existsSync(index)) entries[`${layer}/${name}/index`] = index
    }
  }
  return entries
}

/** Writes style.css, tokens.css (a re-export of the tokens) and components.json next to the JavaScript. */
function kitCss(): Plugin {
  return {
    name: 'platform-ui-kit-css',
    closeBundle() {
      const dist = join(root, 'dist')
      mkdirSync(dist, { recursive: true })
      copyFileSync(src('style.css'), join(dist, 'style.css'))
      // Machine-readable component list for docs and AI agents. Step 11 adds props, tokens and usage notes.
      const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as {
        version: string
      }
      const components = JSON.parse(readFileSync(src('components.meta.json'), 'utf8')) as unknown[]
      writeFileSync(
        join(dist, 'components.json'),
        `${JSON.stringify({ version: pkg.version, components }, null, 2)}\n`,
      )
      writeFileSync(
        join(dist, 'tokens.css'),
        "@import '@brewflocktechnologies-ui/ui-tokens/tokens.css';\n",
      )
    },
  }
}

// ESM only. Nothing from Vue or Nuxt UI is bundled: the app owns their versions.
export default defineConfig({
  plugins: [vue(), kitCss()],
  build: {
    lib: {
      entry: {
        index: src('index.ts'),
        vite: src('vite.ts'),
        resolver: src('resolver.ts'),
        ...componentEntries(),
      },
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
        /^@tanstack\//,
        /^@brewflocktechnologies-ui\//,
        /^vite$/,
      ],
      output: { preserveModules: true, preserveModulesRoot: 'src', entryFileNames: '[name].js' },
    },
  },
})
