import { describe, expect, it } from 'vitest'
import { addNonce, makeNonce, policyFor, VARY } from '../src/core/headers'

describe('addNonce', () => {
  it('adds the nonce to inline scripts and styles', () => {
    expect(addNonce('<script>a()</script><style>b{}</style>', 'N')).toBe(
      '<script nonce="N">a()</script><style nonce="N">b{}</style>',
    )
  })
  it('keeps attributes, and does not add a second nonce', () => {
    expect(addNonce('<script type="module" src="/a.js"></script>', 'N')).toBe(
      '<script nonce="N" type="module" src="/a.js"></script>',
    )
    expect(addNonce('<script nonce="old">a()</script>', 'N')).toBe(
      '<script nonce="old">a()</script>',
    )
  })
  it('leaves other tags alone, and does not match a tag that only starts with the word', () => {
    expect(addNonce('<p>script</p><scripts></scripts>', 'N')).toContain('<p>script</p>')
  })
})

describe('makeNonce', () => {
  it('is 128 bits of base64 and differs each time', () => {
    const a = makeNonce()
    expect(a).toMatch(/^[A-Za-z0-9+/]{22}==$/)
    expect(makeNonce()).not.toBe(a)
  })
  it('uses the random source it is given', () => {
    expect(makeNonce(() => new Uint8Array(16))).toBe('AAAAAAAAAAAAAAAAAAAAAA==')
  })
})

describe('policy and vary', () => {
  it('puts the nonce into every placeholder', () => {
    expect(policyFor("script-src 'nonce-{nonce}'; style-src 'nonce-{nonce}'", 'N')).toBe(
      "script-src 'nonce-N'; style-src 'nonce-N'",
    )
  })
  it('leaves a policy with no placeholder as it is', () => {
    expect(policyFor("default-src 'self'", 'N')).toBe("default-src 'self'")
    expect(policyFor('a-{nonce}', undefined)).toBe('a-')
  })
  it('varies on host, cookie and the colour hint', () => {
    expect(VARY).toBe('Cookie, Host, Sec-CH-Prefers-Color-Scheme')
  })
})
