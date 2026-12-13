#!/usr/bin/env node
/**
 * Proves the published packages work outside this repository.
 *
 *   node scripts/pack-consumer.mjs [--nuxt-ui <version>] [--keep]
 *
 * 1. Packs @brewflocktechnologies-ui/ui-tokens and ui-kit into tarballs (what the registry would serve).
 * 2. Copies the test app (the playground's configuration with the inbox in scripts/consumer-app/src) to a
 *    temporary folder outside the workspace and installs the tarballs there with npm, so no workspace link can hide a missing file.
 * 3. Typechecks and builds it with the requested Nuxt UI version (the oldest and newest in the peer range in CI).
 * 4. Serves the build and runs the browser smoke test (apps/storybook/tests/consumer-smoke.spec.ts).
 */
import { spawn, spawnSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const flag = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const nuxtUi = flag('--nuxt-ui')
const keep = args.includes('--keep')
const isWindows = process.platform === 'win32'
const bin = (name) => (isWindows ? `${name}.cmd` : name)

function run(cmd, cmdArgs, options = {}) {
  console.log(`\n$ ${cmd} ${cmdArgs.join(' ')}`)
  const r = spawnSync(bin(cmd), cmdArgs, { stdio: 'inherit', shell: isWindows, ...options })
  if (r.status !== 0)
    throw new Error(`${cmd} ${cmdArgs[0] ?? ''} failed with exit code ${r.status}`)
}

const artifacts = join(root, '.artifacts')
rmSync(artifacts, { recursive: true, force: true })
mkdirSync(artifacts, { recursive: true })
for (const pkg of ['packages/tokens', 'packages/ui-kit']) {
  run('pnpm', ['pack', '--pack-destination', artifacts], { cwd: join(root, pkg) })
}
const tarballs = readdirSync(artifacts).filter((f) => f.endsWith('.tgz'))
const tarball = (prefix) => {
  const f = tarballs.find((t) => t.startsWith(prefix))
  if (!f) throw new Error(`No tarball for ${prefix}`)
  return join(artifacts, f).replaceAll('\\', '/')
}
const tokensTgz = tarball('brewflocktechnologies-ui-ui-tokens')
const kitTgz = tarball('brewflocktechnologies-ui-ui-kit')

const dir = mkdtempSync(join(tmpdir(), 'platform-ui-consumer-'))
console.log(`\nConsumer app: ${dir}`)
const playground = join(root, 'apps/playground')
cpSync(join(root, 'scripts/consumer-app/src'), join(dir, 'src'), { recursive: true })
for (const item of ['index.html', 'vite.config.ts', 'components.d.ts', 'auto-imports.d.ts']) {
  if (existsSync(join(playground, item)))
    cpSync(join(playground, item), join(dir, item), { recursive: true })
}
// The playground's tsconfig extends the repo's base config, which does not exist out here: inline it.
const baseTs = JSON.parse(readFileSync(join(root, 'tsconfig.base.json'), 'utf8'))
writeFileSync(
  join(dir, 'tsconfig.json'),
  JSON.stringify({
    compilerOptions: { ...baseTs.compilerOptions, types: ['vite/client'] },
    include: [
      'src/**/*.ts',
      'src/**/*.vue',
      'vite.config.ts',
      'auto-imports.d.ts',
      'components.d.ts',
    ],
  }),
)

const source = JSON.parse(readFileSync(join(playground, 'package.json'), 'utf8'))
const kitPkg = JSON.parse(readFileSync(join(root, 'packages/ui-kit/package.json'), 'utf8'))
const consumer = {
  name: 'consumer',
  private: true,
  type: 'module',
  scripts: { build: 'vite build', typecheck: 'vue-tsc --noEmit' },
  dependencies: {
    ...Object.fromEntries(
      Object.entries(source.dependencies).filter(
        ([k]) => !k.startsWith('@brewflocktechnologies-ui/'),
      ),
    ),
    '@nuxt/ui': nuxtUi ?? source.dependencies['@nuxt/ui'],
    '@brewflocktechnologies-ui/ui-kit': `file:${kitTgz}`,
    '@brewflocktechnologies-ui/ui-tokens': `file:${tokensTgz}`,
  },
  devDependencies: source.devDependencies,
  // The kit asks for ui-tokens by version; there is no registry here, so point it at the tarball.
  overrides: { '@brewflocktechnologies-ui/ui-tokens': `file:${tokensTgz}` },
}
writeFileSync(join(dir, 'package.json'), JSON.stringify(consumer, null, 2))
console.log(
  `Kit peer range for @nuxt/ui: ${kitPkg.peerDependencies['@nuxt/ui']}. Installing: ${consumer.dependencies['@nuxt/ui']}`,
)

let preview
try {
  run('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error'], { cwd: dir })
  run('npx', ['vue-tsc', '--noEmit'], { cwd: dir })
  run('npx', ['vite', 'build'], { cwd: dir })

  const port = 4173
  preview = spawn(
    bin('npx'),
    ['vite', 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1'],
    // On Linux and macOS the server is a child of npx: give them their own process group, to stop both.
    { cwd: dir, shell: isWindows, stdio: 'inherit', detached: !isWindows },
  )
  const url = `http://127.0.0.1:${port}`
  for (let i = 0; ; i++) {
    try {
      if ((await fetch(url)).ok) break
    } catch {
      /* not up yet */
    }
    if (i > 60) throw new Error('The preview server did not start')
    await new Promise((r) => setTimeout(r, 500))
  }
  run(
    'pnpm',
    [
      '--filter',
      'storybook',
      'exec',
      'playwright',
      'test',
      'tests/consumer-smoke.spec.ts',
      'tests/consumer-inbox.spec.ts',
    ],
    {
      cwd: root,
      env: { ...process.env, CONSUMER_URL: url },
    },
  )
  console.log('\nThe packed packages install, typecheck, build and run outside the repository.')
} finally {
  if (preview && !preview.killed) {
    if (isWindows)
      spawnSync('taskkill', ['/pid', String(preview.pid), '/T', '/F'], { stdio: 'ignore' })
    else process.kill(-preview.pid, 'SIGTERM')
  }
  if (!keep && existsSync(dir)) rmSync(dir, { recursive: true, force: true })
}
