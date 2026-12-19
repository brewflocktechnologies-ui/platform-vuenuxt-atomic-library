// Runs in plain Node: no document and no window. A plain Vue app (no Nuxt) can render on a server.
import { createSSRApp, h } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import ui from '@nuxt/ui/vue-plugin'
import UApp from '@nuxt/ui/components/App.vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import { PlatformUI } from '@brewflocktechnologies-ui/ui-kit'
import App from '../src/App.vue'
import AtomsPage from '../src/pages/AtomsPage.vue'

async function render(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/atoms', component: AtomsPage, meta: { layer: 'atom' } }],
  })
  const app = createSSRApp({ render: () => h(UApp, null, { default: () => h(App) }) })
  app.use(router).use(ui).use(PlatformUI)
  await router.push(path)
  await router.isReady()
  return renderToString(app)
}

describe('server rendering a plain Vue app', () => {
  it('has no browser globals', () => {
    expect(typeof document).toBe('undefined')
    expect(typeof window).toBe('undefined')
  })

  it('renders the playground page with the kit, with no error', async () => {
    const html = await render('/atoms')
    expect(html).toContain('Platform UI components')
    expect(html).toContain('<header')
    expect(html.length).toBeGreaterThan(5_000)
  })

  it('renders the same page twice with the same output, apart from the demo clock', async () => {
    // The demo's messages are dated from "now", so the time stamps are the only thing that may differ.
    const clock = (html: string) => html.replace(/datetime="[^"]+"/g, 'datetime=""')
    expect(clock(await render('/atoms'))).toBe(clock(await render('/atoms')))
  })
})
