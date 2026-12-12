import { expect, test } from '@playwright/test'
import { capture, comparePair, diffCaptureSets } from './compare'

// Proves the pixel gate can fail: this story's "kit" side differs from Nuxt UI by one pixel, and the retries
// that absorb rendering noise do not hide a real difference.
test('the pixel comparison detects a one-pixel difference, even with retries', async ({ page }) => {
  const { failures } = await comparePair(page, 'parity-selftest--expected-to-differ', 'light')
  expect(failures.length).toBeGreaterThan(0)
})

test('the pixel comparison accepts a rendering that matches itself', async ({ page }) => {
  const a = await capture(page, 'parity-components-button--states', 'light', 'ref')
  expect(a.images.size).toBeGreaterThan(0)
  expect(diffCaptureSets([a], [a])).toEqual([])
})
