import { expect, test } from '@playwright/test'
import { capture, diffCaptures } from './compare'

// Proves the pixel gate can fail: this story's "kit" side differs from Nuxt UI by one pixel.
test('the pixel comparison detects a one-pixel difference', async ({ page }) => {
  const kit = await capture(page, 'parity-selftest--expected-to-differ', 'light', 'kit')
  const ref = await capture(page, 'parity-selftest--expected-to-differ', 'light', 'ref')
  expect(diffCaptures(kit, ref).length).toBeGreaterThan(0)
})

test('the pixel comparison accepts two identical renderings', async ({ page }) => {
  const a = await capture(page, 'parity-atoms-button--states', 'light', 'ref')
  const b = await capture(page, 'parity-atoms-button--states', 'light', 'ref')
  expect(diffCaptures(a, b)).toEqual([])
})
