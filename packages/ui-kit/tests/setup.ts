import { createRouter, createMemoryHistory } from 'vue-router'
import ui from '@nuxt/ui/vue-plugin'
import { config, enableAutoUnmount } from '@vue/test-utils'
import { afterEach } from 'vitest'

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/', component: { template: '<div />' } }],
})
config.global.plugins = [router, ui]

// Components from one test must not keep running (clocks, watchers) in the next.
enableAutoUnmount(afterEach)

// jsdom has no layout, so a few browser methods that Nuxt UI and Reka UI call do not exist.
if (typeof Element !== 'undefined' && !Element.prototype.scrollIntoView)
  Element.prototype.scrollIntoView = () => undefined
