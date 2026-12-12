import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { compare, flatten, hasDrift, markdown } from '../scripts/drift'
import { buildFigmaTokensStudio } from '../build/emit'
import { realTokens } from './helpers'

const studio = () =>
  JSON.parse(JSON.stringify(buildFigmaTokensStudio(realTokens()))) as Record<string, unknown>

describe('design tool drift', () => {
  it('flattens the Tokens Studio sets into set/path keys', () => {
    const flat = flatten(studio())
    expect(flat.get('primitives/color/white')?.value).toBe('#ffffff')
    expect(flat.get('light/owner/ai')?.value).toBe('{color.feedback.info}')
    expect(flat.get('dark/color/feedback/primary')?.value).toBe('{color.green.400}')
    expect(flat.size).toBeGreaterThan(400)
  })

  it('finds no drift when the design tool has exactly what the repository generates', () => {
    expect(hasDrift(compare(flatten(studio()), flatten(studio())))).toBe(false)
  })

  it('finds a changed value, a token added in the design tool and a token removed from it', () => {
    const design = studio() as Record<string, Record<string, Record<string, unknown>>>
    ;(design.light!.owner!.ai as { value: string }).value = '{color.feedback.primary}'
    design.light!.owner!.brand = { value: '{color.feedback.primary}', type: 'color' }
    delete design.light!.owner!.queue
    const d = compare(flatten(studio()), flatten(design))
    expect(d.changed).toEqual([
      {
        token: 'light/owner/ai',
        repo: '{color.feedback.info}',
        design: '{color.feedback.primary}',
      },
    ])
    expect(d.onlyInDesign).toEqual(['light/owner/brand'])
    expect(d.onlyInRepo).toEqual(['light/owner/queue'])
    expect(hasDrift(d)).toBe(true)
  })

  it('writes an issue body that names each difference', () => {
    const design = studio() as Record<string, Record<string, Record<string, unknown>>>
    ;(design.light!.owner!.ai as { value: string }).value = '#ff0000'
    const text = markdown(compare(flatten(studio()), flatten(design)))
    expect(text).toContain('Token drift')
    expect(text).toContain('`light/owner/ai`')
    expect(text).toContain('source of truth')
  })

  it('reads the generated file the same way the CLI does', () => {
    // dist/figma.tokens-studio.json is produced by the token build; both come from the same function.
    const file = join(__dirname, '../dist/figma.tokens-studio.json')
    expect(
      compare(flatten(JSON.parse(readFileSync(file, 'utf8'))), flatten(studio())).changed,
    ).toEqual([])
  })
})
