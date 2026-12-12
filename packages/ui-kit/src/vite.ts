import type { Plugin } from 'vite'
import { themeBootstrapScript } from './theme/bootstrap'

export interface ThemeBootstrapOptions {
  /** CSP nonce to put on the inline script. If you use a hash instead, use `themeBootstrapHash`. */
  nonce?: string
}

/** Vite plugin: inlines the pre-paint theme script at the start of <head>, so there is no flash of the wrong brand. */
export function platformThemeBootstrap(options: ThemeBootstrapOptions = {}): Plugin {
  return {
    name: 'platform-theme-bootstrap',
    transformIndexHtml: () => [
      {
        tag: 'script',
        attrs: options.nonce ? { nonce: options.nonce } : undefined,
        children: themeBootstrapScript,
        injectTo: 'head-prepend',
      },
    ],
  }
}
