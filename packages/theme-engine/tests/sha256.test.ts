import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import fc from 'fast-check'
import { sha256, sha256Hex, sha256Integrity } from '../src/sha256'

describe('sha256', () => {
  it('matches the known test vectors', () => {
    expect(sha256Hex('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
    expect(sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    )
  })

  it('agrees with Node for any input', () => {
    fc.assert(
      fc.property(fc.uint8Array({ maxLength: 300 }), (bytes) => {
        const expected = createHash('sha256').update(bytes).digest()
        expect(Buffer.from(sha256(bytes)).equals(expected)).toBe(true)
        expect(sha256Integrity(bytes)).toBe(`sha256-${expected.toString('base64')}`)
      }),
      { numRuns: 200 },
    )
  })

  it('hashes text as UTF-8', () => {
    expect(sha256Integrity('é')).toBe(`sha256-${createHash('sha256').update('é').digest('base64')}`)
  })
})
