import { describe, expect, it } from 'vitest'
import { loadTokens } from '../build/model.ts'
import { validate } from '../build/validate.ts'
import { minimalFiles, realTokens, replaceFile, withFile } from './helpers.ts'

const rules = (files = minimalFiles()) => validate(loadTokens(files)).map((v) => v.rule)

describe('token validation', () => {
  it('accepts the real token set', () => {
    expect(validate(realTokens())).toEqual([])
  })

  it('accepts the minimal fixture', () => {
    expect(rules()).toEqual([])
  })

  it('fails when a semantic colour has no dark value', () => {
    const files = withFile(minimalFiles(), {
      file: 'semantic/extra.light.json',
      json: {
        color: { $type: 'color', extra: { $value: '{color.white}', $description: 'Extra.' } },
      },
    })
    expect(rules(files)).toContain('light-dark')
  })

  it('fails when a semantic token has no description', () => {
    const files = replaceFile(minimalFiles(), 'semantic/color.light.json', {
      color: { $type: 'color', bg: { $value: '{color.white}' } },
    })
    expect(rules(files)).toContain('description')
  })

  it('fails when a semantic token holds a raw value', () => {
    const files = replaceFile(minimalFiles(), 'semantic/color.light.json', {
      color: {
        $type: 'color',
        bg: { $value: { colorSpace: 'oklch', components: [1, 0, 0] }, $description: 'Background.' },
      },
    })
    expect(rules(files)).toContain('raw-value')
  })

  it('fails when a chat token references a primitive', () => {
    const files = replaceFile(minimalFiles(), 'chat/owner.json', {
      owner: { $type: 'color', ai: { $value: '{color.white}', $description: 'AI owner.' } },
    })
    expect(rules(files)).toContain('primitive-outside-semantic')
  })

  it('fails when a component token references a primitive', () => {
    const files = withFile(minimalFiles(), {
      file: 'component/box.json',
      json: { box: { bg: { $type: 'color', $value: '{color.white}', $description: 'Box.' } } },
    })
    expect(rules(files)).toContain('primitive-outside-semantic')
  })

  it('fails when a component token references another component token', () => {
    const files = withFile(
      withFile(minimalFiles(), {
        file: 'component/a.json',
        json: { a: { bg: { $type: 'color', $value: '{color.bg}', $description: 'A.' } } },
      }),
      {
        file: 'component/b.json',
        json: { b: { bg: { $type: 'color', $value: '{a.bg}', $description: 'B.' } } },
      },
    )
    expect(rules(files)).toContain('component-reference')
  })

  it('fails on a missing reference', () => {
    const files = replaceFile(minimalFiles(), 'semantic/color.light.json', {
      color: { $type: 'color', bg: { $value: '{color.nope}', $description: 'Background.' } },
    })
    expect(rules(files)).toContain('dtcg')
  })

  it('fails on a circular reference', () => {
    const files = withFile(minimalFiles(), {
      file: 'semantic/loop.json',
      json: {
        loop: {
          $type: 'color',
          a: { $value: '{loop.b}', $description: 'A.' },
          b: { $value: '{loop.a}', $description: 'B.' },
        },
      },
    })
    expect(rules(files)).toContain('dtcg')
  })

  it('fails on an invalid colour literal', () => {
    const files = replaceFile(minimalFiles(), 'primitives/color.json', {
      color: { $type: 'color', white: { $value: '#ffffff' }, black: { $value: '#000000' } },
    })
    expect(rules(files)).toContain('dtcg')
  })

  it('fails when a token has no $type', () => {
    const files = withFile(minimalFiles(), {
      file: 'primitives/loose.json',
      json: { loose: { $value: 1 } },
    })
    expect(rules(files)).toContain('dtcg')
  })

  it('fails on names that are not lowercase kebab-case', () => {
    const files = withFile(minimalFiles(), {
      file: 'primitives/names.json',
      json: { Space: { $type: 'number', big_one: { $value: 1 } } },
    })
    expect(rules(files)).toContain('naming')
  })

  it('fails when two paths emit the same CSS variable', () => {
    const files = withFile(minimalFiles(), {
      file: 'semantic/clash.json',
      json: {
        clash: {
          $type: 'color',
          'a-b': { c: { $value: '{color.white}', $description: 'One.' } },
          a: { 'b-c': { $value: '{color.white}', $description: 'Two.' } },
        },
      },
    })
    expect(rules(files)).toContain('css-collision')
  })

  it('fails when a token is defined twice', () => {
    const files = withFile(minimalFiles(), {
      file: 'primitives/dupe.json',
      json: {
        color: {
          $type: 'color',
          white: { $value: { colorSpace: 'oklch', components: [1, 0, 0] } },
        },
      },
    })
    expect(rules(files)).toContain('duplicate')
  })
})
