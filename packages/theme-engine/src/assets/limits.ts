/**
 * Limits for everything a tenant uploads besides tokens. One object, used by the checks and by the kit's
 * upload forms, so the browser and the server can never disagree.
 */
export const ASSET_LIMITS = {
  archive: {
    maxCompressedBytes: 20 * 1024 * 1024,
    maxExpandedBytes: 60 * 1024 * 1024,
    /** Expanded size divided by compressed size. A zip bomb is far above this. */
    maxRatio: 20,
    maxFiles: 200,
    maxPathDepth: 6,
  },
  logo: { formats: ['image/svg+xml', 'image/png', 'image/webp'], maxBytes: 512 * 1024 },
  favicon: {
    formats: ['image/svg+xml', 'image/png', 'image/x-icon', 'image/vnd.microsoft.icon'],
    maxBytes: 128 * 1024,
  },
  raster: { maxSidePx: 4096 },
  svg: { maxNodes: 2000, maxDepth: 32, maxAttributeBytes: 100 * 1024 },
  font: {
    formats: ['font/woff2'],
    maxBytesPerFile: 400 * 1024,
    maxFiles: 6,
    maxWeights: 4,
    /** The size the font declares for itself once unpacked. Larger is a decompression trick. */
    maxSfntBytes: 2 * 1024 * 1024,
    maxTables: 64,
  },
  icons: {
    maxLocalIconBytes: 20 * 1024,
    /** Icon collections installed in the kit. Tenants cannot add one. */
    collections: ['lucide'],
    /** Places in the interface a tenant may give its own icon. */
    slots: ['assistant', 'brand', 'empty-state', 'inbox'],
  },
} as const
