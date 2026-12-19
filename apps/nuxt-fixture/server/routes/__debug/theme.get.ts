import { createError, defineEventHandler } from 'h3'

/** Which tenant and revision this request resolved to. Only for the test harness: off unless FIXTURE_DEBUG=1. */
export default defineEventHandler((event) => {
  if (process.env.FIXTURE_DEBUG !== '1') throw createError({ statusCode: 404 })
  const t = event.context.platformTheme as
    | {
        tenantId: string | null
        artifact: { revision: string } | null
        origin: string
        mode: string
        themeKey: string
        degradedReason?: string
      }
    | undefined
  return {
    tenantId: t?.tenantId ?? null,
    revision: t?.artifact?.revision ?? null,
    origin: t?.origin ?? null,
    mode: t?.mode ?? null,
    themeKey: t?.themeKey ?? null,
    degradedReason: t?.degradedReason ?? null,
  }
})
