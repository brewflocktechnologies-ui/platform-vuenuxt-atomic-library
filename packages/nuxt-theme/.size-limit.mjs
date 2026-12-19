// What the module adds to an app's browser bundle: its plugin and composables. In a Nuxt client build
// `import.meta.server` is false, so the server-only code (the engine, the stylesheet builder) is dropped. The same
// is done here. Vue, Nuxt's own `#imports` and the kit are not counted: the app has them anyway.
const external = ['vue', '#imports', '@brewflocktechnologies-ui/ui-kit']

export default [
  {
    name: 'the module in the browser (plugin and composables; Vue, Nuxt and the kit excluded)',
    path: ['dist/runtime/plugin.js', 'dist/runtime/composables.js'],
    gzip: true,
    limit: '2 kB',
    ignore: external,
    modifyEsbuildConfig: (config) => ({
      ...config,
      define: { ...config.define, 'import.meta.server': 'false', 'import.meta.client': 'true' },
      external: [...(config.external ?? []), ...external],
    }),
  },
  {
    name: 'the optional web-vitals helper (the plugin, without the lazily loaded web-vitals library)',
    path: ['dist/runtime/vitals.js'],
    gzip: true,
    limit: '1.5 kB',
    ignore: [...external, 'web-vitals'],
    modifyEsbuildConfig: (config) => ({
      ...config,
      define: { ...config.define, 'import.meta.server': 'false', 'import.meta.client': 'true' },
      external: [...(config.external ?? []), ...external, 'web-vitals'],
    }),
  },
]
