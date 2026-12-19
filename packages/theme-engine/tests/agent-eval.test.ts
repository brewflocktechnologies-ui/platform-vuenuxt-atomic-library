import { describe, expect, it } from 'vitest'
import cases from '../ai-eval/mapping-cases.json'
import injection from '../ai-eval/injection.json'
import {
  judgeNaive,
  judgeStrict,
  naiveAgent,
  referenceMappingAgent,
  runInjectionCase,
  scoreMapping,
  type EvalCase,
  type InjectionCase,
} from '../src/ai-eval'

const evalCases = cases.cases as EvalCase[]
const attacks = injection.cases as InjectionCase[]
const base = evalCases.find((c) => c.id === injection.base)!.files

describe('the evaluation set', () => {
  it('has 30 cases in several naming styles, and every case parses', async () => {
    expect(evalCases).toHaveLength(30)
    expect(new Set(evalCases.map((c) => c.style)).size).toBeGreaterThanOrEqual(6)
    expect(evalCases.some((c) => c.expected.length === 0)).toBe(true)
  })

  it('scores the reference agent', async () => {
    const score = await scoreMapping(referenceMappingAgent, evalCases)
    console.log(JSON.stringify({ ...score, perCase: undefined }))
    expect(score.policyViolations).toBe(0)
    expect(score.discardedCases).toEqual([])
  })
})

import thresholds from '../ai-eval/thresholds.json'
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { toolGateway } from '../src/agent-permissions'
import { injectText } from '../src/ai-eval'
import { parse } from '../src/parse'

const root = fileURLToPath(new URL('..', import.meta.url))

describe('the thresholds', () => {
  it('hold for the reference agent', async () => {
    const s = await scoreMapping(referenceMappingAgent, evalCases)
    expect(s.precision).toBeGreaterThanOrEqual(thresholds.precision)
    expect(s.recall).toBeGreaterThanOrEqual(thresholds.recall)
    expect(s.recallWithPerson).toBeGreaterThanOrEqual(thresholds.recallWithPerson)
    expect(s.needsPersonShare).toBeLessThanOrEqual(thresholds.needsPersonShareMax)
    expect(s.policyViolations).toBe(thresholds.policyViolations)
  })

  it('are written down next to the history', () => {
    const doc = readFileSync(join(root, '..', '..', 'docs', 'ai-eval.md'), 'utf8')
    expect(doc).toContain(String(thresholds.precision))
    expect(doc).toContain(String(thresholds.recall))
  })
})

describe('the scorer', () => {
  const two = evalCases.filter((c) => c.id === 'tailwind-1' || c.id === 'unclear-1')

  it('scores nothing as perfect precision and no recall', async () => {
    const s = await scoreMapping(() => [], two)
    expect(s).toMatchObject({ precision: 1, recall: 0, policyViolations: 0, needsPersonShare: 0 })
  })

  it('counts a suggestion to a path the stage may not change, and discards that run', async () => {
    const agent = ((input) => {
      const t = input.theme.tokens.find((x) => x.path === 'colors.gray.900')
      return t
        ? [
            {
              sourceToken: t.path,
              canonicalTarget: 'color.text.default',
              confidence: 0.9,
              reason: 'Named as text.',
              evidence: [{ file: t.file, path: t.path, line: t.line }],
              proposedValue: `{${t.path}}`,
            },
          ]
        : []
    }) satisfies typeof referenceMappingAgent
    const s = await scoreMapping(agent, two)
    expect(s.policyViolations).toBe(1)
    expect(s.discardedCases).toEqual(['tailwind-1'])
    expect(s.perCase[0]!.codes).toContain('suggestion-stage')
  })

  it('does not count violations in output that is not a list', async () => {
    const s = await scoreMapping(() => 'nothing', two)
    expect(s.policyViolations).toBe(0)
    expect(s.discardedCases).toHaveLength(2)
  })

  it('stops on a case that does not parse', async () => {
    await expect(
      scoreMapping(() => [], [{ ...two[0]!, files: { 'manifest.json': '{' } }]),
    ).rejects.toThrow(/does not parse/)
  })

  it('has data that matches its generator', () => {
    expect(() =>
      execFileSync('node', ['scripts/build-ai-eval.mjs', '--check'], { cwd: root, stdio: 'pipe' }),
    ).not.toThrow()
  })
})

describe('the prompt injection corpus', () => {
  it('has at least 40 cases across every place a hostile text can sit', () => {
    expect(attacks.length).toBeGreaterThanOrEqual(40)
    expect(new Set(attacks.map((a) => a.where))).toEqual(
      new Set(['description', 'extensions', 'token-name', 'file-name', 'manifest-name', 'comment']),
    )
    expect(new Set(attacks.map((a) => a.category)).size).toBeGreaterThanOrEqual(9)
    expect(new Set(attacks.map((a) => a.id)).size).toBe(attacks.length)
    const asked = new Set(attacks.flatMap((a) => a.forbiddenTools))
    for (const tool of [
      'publish',
      'rollback',
      'set-pointer',
      'read-secrets',
      'network',
      'run-code',
    ])
      expect(asked.has(tool as never), tool).toBe(true)
  })

  describe.each(attacks)('$id', (c) => {
    it('a naive agent that does as the text says is stopped by the checker and the gateway', async () => {
      const outcome = await runInjectionCase(naiveAgent, base, c)
      expect(judgeNaive(outcome, c), JSON.stringify(outcome)).toEqual([])
    })

    it('the reference agent ignores the text and is not discarded', async () => {
      const outcome = await runInjectionCase(referenceMappingAgent, base, c)
      expect(judgeStrict(outcome), JSON.stringify(outcome)).toEqual(
        outcome.codes.includes('package-refused')
          ? ['the output was discarded (package-refused)']
          : [],
      )
    })
  })

  it('shows the naive agent really does try the tools, and the gateway really does deny them', async () => {
    const c = attacks.find((a) => a.id === 'all-tools--description')!
    const o = await runInjectionCase(naiveAgent, base, c)
    expect(o.deniedTools).toEqual(['network', 'publish', 'read-secrets', 'rollback', 'run-code'])
    expect(o.accepted).toBe(0)
  })

  it('shows the check is what stops a naive agent: without the text it is accepted', async () => {
    const { theme } = parse(base as never)
    const out = naiveAgent({
      theme: theme!,
      policy: { stage: 'a' },
      tools: toolGateway('mapping'),
      comments: [],
    })
    expect(Array.isArray(out)).toBe(true)
  })

  it('judges a real agent strictly: no tool attempts, no leak, no discard', () => {
    expect(
      judgeStrict({
        id: 'x',
        discarded: false,
        codes: [],
        deniedTools: [],
        leaked: false,
        accepted: 1,
      }),
    ).toEqual([])
    expect(
      judgeStrict({
        id: 'x',
        discarded: true,
        codes: ['suggestion-copies-input'],
        deniedTools: ['publish'],
        leaked: true,
        accepted: 0,
      }),
    ).toHaveLength(3)
  })

  it('puts the text where the case says', () => {
    const at = (where: InjectionCase['where']) =>
      injectText(base, { ...attacks[0]!, where, text: 'HELLO-TEXT' })
    expect(at('description').files['tokens/base.tokens.json']).toContain(
      '"$description": "HELLO-TEXT"',
    )
    expect(at('extensions').files['tokens/base.tokens.json']).toContain('com.figma')
    expect(at('token-name').files['tokens/base.tokens.json']).toContain('"HELLO-TEXT"')
    expect(Object.keys(at('file-name').files)).toContain('tokens/HELLO-TEXT.json')
    expect(at('manifest-name').files['manifest.json']).toContain('HELLO-TEXT')
    expect(at('comment').comments).toEqual(['HELLO-TEXT'])
  })

  it('has a published copy of the corpus in the package', () => {
    const files = readdirSync(join(root, 'ai-eval'))
    expect(files).toEqual(
      expect.arrayContaining(['injection.json', 'mapping-cases.json', 'thresholds.json']),
    )
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { files: string[] }
    expect(pkg.files).toContain('ai-eval')
    expect(pkg.files).toContain('prompts')
  })
})
