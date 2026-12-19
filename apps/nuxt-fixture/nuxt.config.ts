// The module is listed before @nuxt/ui so the colour mode is stored in the cookie the server can read.
export default defineNuxtConfig({
  modules: ['@brewflocktechnologies-ui/nuxt-theme', '@nuxt/ui'],
  platformTheme: {
    hooks: '~~/server/theme-hooks',
    modeCookie: 'p-mode',
    // One salt on every server, so a tenant has one pseudonym in the events.
    eventSalt: 'fixture-salt',
    // Real-reader metrics go to the fixture's own collector (server/api/vitals.post.ts).
    vitals: { endpoint: '/api/vitals' },
    // The security tests start the server with NUXT_PLATFORM_THEME_CSP set, which turns the strict policy on.
  },
  // Under a strict policy, icons must be inline SVG: the default mode adds a <style> element at run time, which has no nonce.
  icon: { mode: 'svg' },
  css: ['~/assets/main.css'],
  compatibilityDate: '2026-01-01',
  devtools: { enabled: false },
  telemetry: false,
})
