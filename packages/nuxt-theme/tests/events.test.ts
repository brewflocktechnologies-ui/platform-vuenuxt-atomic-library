import { describe, expect, it, vi } from 'vitest'
import type { ThemeEvent } from '@brewflocktechnologies-ui/theme-engine'
import { emitResolveEvents, emitThemeEvent } from '../src/core/events'
import type { RequestTheme } from '../src/types'
import { build, hooksFor, memorySource } from './support'

const config = { eventSalt: 'pepper', kitVersion: '0.3.0' }
const northstar = build('northstar')
const source = memorySource({}, {})
const names = (events: ThemeEvent[]) => events.map((e) => e.name)

function collect() {
  const events: ThemeEvent[] = []
  return {
    events,
    hooks: { ...hooksFor('northstar', source), onThemeEvent: (e: ThemeEvent) => events.push(e) },
  }
}
const theme = (extra: Partial<RequestTheme>): Omit<RequestTheme, 'nonce'> => ({
  tenantId: 'northstar',
  artifact: northstar,
  origin: 'current',
  mode: 'light',
  density: 'comfortable',
  themeKey: 'k',
  ...extra,
})

describe('emitThemeEvent', () => {
  it('sends a checked event with the tenant hashed and the kit version added', () => {
    const { events, hooks } = collect()
    emitThemeEvent(hooks, config, 'theme.cache_hit', 'northstar', { revision: northstar.revision })
    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({
      name: 'theme.cache_hit',
      revision: northstar.revision,
      kitVersion: '0.3.0',
    })
    expect(events[0]!.tenant).toMatch(/^[0-9a-f]{12}$/)
    expect(JSON.stringify(events[0])).not.toContain('northstar')
  })

  it('does nothing without a receiver or without a tenant', () => {
    expect(() =>
      emitThemeEvent(hooksFor('x', source), config, 'theme.cache_hit', 'northstar'),
    ).not.toThrow()
    const { events, hooks } = collect()
    emitThemeEvent(hooks, config, 'theme.cache_hit', null)
    expect(events).toEqual([])
  })

  it('uses a random salt for the process when none is set, the same all through it', () => {
    const { events, hooks } = collect()
    emitThemeEvent(hooks, { eventSalt: '' }, 'theme.cache_hit', 'northstar')
    emitThemeEvent(hooks, { eventSalt: '' }, 'theme.cache_hit', 'northstar')
    expect(events[0]!.tenant).toBe(events[1]!.tenant)
    emitThemeEvent(hooks, { eventSalt: 'pepper' }, 'theme.cache_hit', 'northstar')
    expect(events[2]!.tenant).not.toBe(events[0]!.tenant)
    expect(events[0]).not.toHaveProperty('kitVersion')
  })

  it('drops an event that would not pass the checks, and a receiver that throws', () => {
    const { events, hooks } = collect()
    emitThemeEvent(hooks, config, 'theme.resolved', 'northstar', { revision: '#ff0000' })
    expect(events).toEqual([])
    const throwing = {
      ...hooksFor('northstar', source),
      onThemeEvent: vi.fn(() => {
        throw new Error('sink down')
      }),
    }
    expect(() => emitThemeEvent(throwing, config, 'theme.cache_hit', 'northstar')).not.toThrow()
    expect(throwing.onThemeEvent).toHaveBeenCalledOnce()
  })
})

describe('emitResolveEvents', () => {
  it('reports a current theme with its outcome and duration', () => {
    const { events, hooks } = collect()
    emitResolveEvents(hooks, config, theme({}), 12.4)
    expect(names(events)).toEqual(['theme.resolved', 'theme.resolve_duration_ms'])
    expect(events[0]).toMatchObject({
      outcome: 'current',
      durationMs: 12,
      revision: northstar.revision,
    })
  })

  it('reports a fallback to the last known good as degraded, not as an error', () => {
    const { events, hooks } = collect()
    emitResolveEvents(
      hooks,
      config,
      theme({ origin: 'last-known-good', degradedCode: 'not-found' }),
      5,
    )
    expect(names(events)).toEqual(['theme.resolved', 'theme.resolve_duration_ms', 'theme.degraded'])
    expect(events[2]).toMatchObject({ outcome: 'last-known-good', reason: 'not-found' })
  })

  it('reports a failed store or an invalid theme as an error too, with the baseline revision', () => {
    for (const code of ['store-failed', 'invalid'] as const) {
      const { events, hooks } = collect()
      emitResolveEvents(
        hooks,
        config,
        theme({ origin: 'baseline', artifact: null, degradedCode: code }),
        5,
      )
      expect(names(events)).toEqual([
        'theme.resolved',
        'theme.resolve_duration_ms',
        'theme.degraded',
        'theme.error',
      ])
      expect(events[3]).toMatchObject({ revision: 'baseline', reason: code })
    }
  })

  it('reports nothing for a request with no tenant', () => {
    const { events, hooks } = collect()
    emitResolveEvents(
      hooks,
      config,
      theme({ tenantId: null, artifact: null, origin: 'baseline' }),
      1,
    )
    expect(events).toEqual([])
  })

  it('never puts a colour, a URL or an email in an event, whatever the theme holds', () => {
    const { events, hooks } = collect()
    emitResolveEvents(hooks, config, theme({}), 3)
    emitResolveEvents(
      hooks,
      config,
      theme({ origin: 'baseline', artifact: null, degradedCode: 'invalid' }),
      3,
    )
    const text = JSON.stringify(events)
    expect(text).not.toMatch(/#[0-9a-f]{3,8}\b|oklch\(|https?:|\?|@/i)
  })
})
