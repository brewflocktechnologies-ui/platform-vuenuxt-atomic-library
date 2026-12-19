// The module is listed before @nuxt/ui so the colour mode is stored in the cookie the server can read.
export default defineNuxtConfig({
  modules: ['@brewflocktechnologies-ui/nuxt-theme', '@nuxt/ui'],
  platformTheme: {
    hooks: '~~/server/theme-hooks',
    modeCookie: 'p-mode',
    // The security tests start the server with NUXT_PLATFORM_THEME_CSP set, which turns the strict policy on.
  },
  // Under a strict policy, icons must be inline SVG: the default mode adds a <style> element at run time, which has no nonce.
  icon: { mode: 'svg' },
  css: ['~/assets/main.css'],
  compatibilityDate: '2026-01-01',
  devtools: { enabled: false },
  telemetry: false,
})
