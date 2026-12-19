import { spawn, type ChildProcess } from 'node:child_process'
import { cpSync, mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
export const appDir = resolve(here, '..', '..')

/** The strict policy of the security tests. The module puts each response's nonce where `{nonce}` is. */
export const STRICT_CSP =
  "default-src 'self'; script-src 'self' 'nonce-{nonce}'; style-src 'self' 'nonce-{nonce}'; img-src 'self' data:; font-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"

const freePort = () =>
  new Promise<number>((res, rej) => {
    const s = createServer()
    s.once('error', rej)
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address() as { port: number }
      s.close(() => res(port))
    })
  })

export interface Running {
  ports: number[]
  /** A copy of the themes folder that this run owns and may change. */
  themesDir: string
  /** The theme events the servers have logged so far (one JSON line each, `{ "themeEvent": … }`). */
  events(): Array<Record<string, unknown>>
  /** The web-vitals reports the servers have received (one JSON line each, `{ "vital": � }`). */
  vitals(): Array<Record<string, unknown>>
  stop(): Promise<void>
}

async function waitFor(port: number, child: ChildProcess, log: () => string) {
  const deadline = Date.now() + 60_000
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`The server stopped early:\n${log()}`)
    try {
      const r = await fetch(`http://127.0.0.1:${port}/__debug/theme`)
      if (r.status === 200) return
    } catch {
      /* not listening yet */
    }
    await new Promise((r) => setTimeout(r, 150))
  }
  throw new Error(`The server did not start:\n${log()}`)
}

/**
 * Starts the built app (`nuxt build`, then `node .output/server/index.mjs`), not the dev server, because the
 * built server is what runs in production. `count` separate processes share one themes folder.
 */
export async function startServers(
  options: { count?: number; csp?: boolean } = {},
): Promise<Running> {
  const themesDir = mkdtempSync(join(tmpdir(), 'nuxt-fixture-themes-'))
  cpSync(join(appDir, 'themes-data'), themesDir, { recursive: true })
  const children: ChildProcess[] = []
  const ports: number[] = []
  const outputs: string[] = []
  for (let i = 0; i < (options.count ?? 1); i++) {
    const port = await freePort()
    let output = ''
    outputs.push('')
    const slot = outputs.length - 1
    const child = spawn(process.execPath, ['.output/server/index.mjs'], {
      cwd: appDir,
      env: {
        ...process.env,
        PORT: String(port),
        HOST: '127.0.0.1',
        NITRO_HOST: '127.0.0.1',
        FIXTURE_DEBUG: '1',
        THEMES_DIR: themesDir,
        ...(options.csp ? { NUXT_PLATFORM_THEME_CSP: STRICT_CSP } : {}),
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    child.stdout?.on('data', (d) => {
      output += d
      outputs[slot] += d
    })
    child.stderr?.on('data', (d) => (output += d))
    children.push(child)
    ports.push(port)
    await waitFor(port, child, () => output)
  }
  return {
    ports,
    themesDir,
    events: () =>
      outputs
        .join('\n')
        .split('\n')
        .filter((l) => l.startsWith('{"themeEvent"'))
        .map((l) => (JSON.parse(l) as { themeEvent: Record<string, unknown> }).themeEvent),
    vitals: () =>
      outputs
        .join('\n')
        .split('\n')
        .filter((l) => l.startsWith('{"vital"'))
        .map((l) => (JSON.parse(l) as { vital: Record<string, unknown> }).vital),
    async stop() {
      for (const c of children) c.kill()
      await Promise.all(
        children.map((c) =>
          c.exitCode !== null ? undefined : new Promise((r) => c.once('exit', r)),
        ),
      )
      rmSync(themesDir, { recursive: true, force: true })
    },
  }
}
