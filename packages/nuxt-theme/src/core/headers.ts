/** Tags that run or style the page, and need the request's nonce under a strict policy. */
const TAG = /<(script|style)(?![^>]*\snonce=)/gi

/** Adds `nonce` to every inline `<script>` and `<style>` in a piece of HTML that does not already have one. */
export const addNonce = (html: string, nonce: string): string =>
  html.replace(TAG, `<$1 nonce="${nonce}"`)

/** A new nonce for one response: 128 random bits, base64. */
export function makeNonce(
  random: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n)),
): string {
  let s = ''
  for (const b of random(16)) s += String.fromCharCode(b)
  return btoa(s)
}

/** `Vary` for a themed page: a shared cache must key on the host, the cookie and the colour hint. */
export const VARY = 'Cookie, Host, Sec-CH-Prefers-Color-Scheme'

/** The policy with this response's nonce put in. */
export const policyFor = (template: string, nonce: string | undefined): string =>
  template.replaceAll('{nonce}', nonce ?? '')
