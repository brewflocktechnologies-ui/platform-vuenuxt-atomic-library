// A lab check on the built fixture app: Lighthouse, mobile profile, three tenants, two pages, the median of five
// runs each. It guards against regressions. It does not say what people see in the field: that is measured with
// real-user monitoring (docs/observability.md). Run it with `pnpm --filter nuxt-fixture test:lighthouse`.
import { spawn } from 'node:child_process'
import process from 'node:process'
import { createServer } from 'node:net'
import { cpSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import { launch } from 'chrome-launcher'
import lighthouse from 'lighthouse'

const appDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const BUDGET = { lcp: 2500, cls: 0.1, tbt: 300 } // ms, score, ms
const RUNS = Number(process.env.LH_RUNS ?? 5)
const tenants = ['northstar', 'trailhead', 'bloom']
const paths = ['/', '/form']

const freePort = () =>
  new Promise((res, rej) => {
    const s = createServer()
    s.once('error', rej)
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address()
      s.close(() => res(port))
    })
  })

const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]

const themesDir = mkdtempSync(join(tmpdir(), 'lh-themes-'))
cpSync(join(appDir, 'themes-data'), themesDir, { recursive: true })
const port = await freePort()
const server = spawn(process.execPath, ['.output/server/index.mjs'], {
  cwd: appDir,
  env: {
    ...process.env,
    PORT: String(port),
    HOST: '127.0.0.1',
    NITRO_HOST: '127.0.0.1',
    THEMES_DIR: themesDir,
  },
  stdio: 'ignore',
})
for (let i = 0; ; i++) {
  try {
    if (
      (
        await fetch(`http://127.0.0.1:${port}/_nuxt/`, {
          headers: { host: `northstar.localhost:${port}` },
        })
      ).status
    )
      break
  } catch {
    /* not up yet */
  }
  if (i > 100) throw new Error('The server did not start')
  await new Promise((r) => setTimeout(r, 200))
}

const chrome = await launch({
  chromePath: chromium.executablePath(),
  chromeFlags: ['--headless=new', '--no-sandbox', '--disable-gpu'],
})
const failures = []
const rows = []
try {
  for (const tenant of tenants) {
    for (const path of paths) {
      const lcp = []
      const cls = []
      const tbt = []
      for (let i = 0; i < RUNS; i++) {
        const r = await lighthouse(
          `http://${tenant}.localhost:${port}${path}`,
          { port: chrome.port, output: 'json', logLevel: 'error', onlyCategories: ['performance'] },
          undefined,
        )
        const a = r.lhr.audits
        lcp.push(a['largest-contentful-paint'].numericValue)
        cls.push(a['cumulative-layout-shift'].numericValue)
        tbt.push(a['total-blocking-time'].numericValue)
      }
      const m = { lcp: median(lcp), cls: median(cls), tbt: median(tbt) }
      rows.push(
        `| ${tenant} | ${path} | ${m.lcp.toFixed(0)} ms | ${m.cls.toFixed(3)} | ${m.tbt.toFixed(0)} ms |`,
      )
      for (const k of ['lcp', 'cls', 'tbt'])
        if (m[k] > BUDGET[k])
          failures.push(
            `${tenant} ${path}: ${k.toUpperCase()} ${m[k].toFixed(k === 'cls' ? 3 : 0)} is over ${BUDGET[k]}`,
          )
    }
  }
} finally {
  await chrome.kill()
  server.kill()
  rmSync(themesDir, { recursive: true, force: true })
}

const table = [
  `### Lighthouse regression guard (mobile, median of ${RUNS})`,
  '',
  `Budgets: LCP ${BUDGET.lcp} ms, CLS ${BUDGET.cls}, TBT ${BUDGET.tbt} ms.`,
  '',
  '| Tenant | Page | LCP | CLS | TBT |',
  '| --- | --- | --- | --- | --- |',
  ...rows,
  '',
].join('\n')
console.log(table)
if (process.env.GITHUB_STEP_SUMMARY)
  (await import('node:fs')).appendFileSync(process.env.GITHUB_STEP_SUMMARY, table)
if (failures.length) {
  console.error(`Lighthouse budgets exceeded:\n${failures.map((f) => `  ${f}`).join('\n')}`)
  process.exit(1)
}
console.log('Lighthouse budgets met.')
