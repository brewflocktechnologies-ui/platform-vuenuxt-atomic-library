import { describe, expect, it } from 'vitest'
// The kit keeps its own copy of the limits, so an app that installs the kit does not also install the
// engine's SVG, zip and font parsers. This test keeps the two copies the same.
import { ASSET_LIMITS } from '../../theme-engine/src/assets/limits'
import { FAVICON_LIMITS, LOGO_LIMITS } from '../src/theme/branding'

describe('upload limits in the browser and in the engine', () => {
  it('the logo limits are the engine limits', () => {
    expect(LOGO_LIMITS).toEqual(ASSET_LIMITS.logo)
  })

  it('the favicon limits are the engine limits', () => {
    expect(FAVICON_LIMITS).toEqual(ASSET_LIMITS.favicon)
  })
})
