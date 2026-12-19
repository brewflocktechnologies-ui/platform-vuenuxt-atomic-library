#!/usr/bin/env node
/**
 * Writes a CycloneDX 1.5 software bill of materials for each published package, from what pnpm has resolved
 * (`pnpm -r list --prod`): every production dependency, its version, its licence and who depends on it.
 *
 *   node scripts/sbom.mjs [--out sbom]
 *
 * One file per package: `<out>/<name>-<version>.cdx.json`. The release workflow attaches them to the release.
 */
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export const purl = (name, version) =>
  `pkg:npm/${name.startsWith('@') ? `%40${name.slice(1)}` : name}@${version}`

/** Builds the BOM for one project from pnpm's tree. `licences` maps "name@version" to an SPDX id or expression. */
export function buildBom(project, licences, { now = new Date(), serial = randomUUID() } = {}) {
  const components = new Map()
  const edges = new Map()
  const rootRef = purl(project.name, project.version)

  const visit = (name, node, parentRef) => {
    const version = node.version
    if (!version || version.startsWith('link:')) return
    const ref = purl(name, version)
    if (!edges.has(parentRef)) edges.set(parentRef, new Set())
    edges.get(parentRef).add(ref)
    if (components.has(ref)) return
    const licence = licences.get(`${name}@${version}`)
    components.set(ref, {
      type: 'library',
      'bom-ref': ref,
      ...(name.startsWith('@') && { group: name.split('/')[0] }),
      name: name.startsWith('@') ? name.split('/')[1] : name,
      version,
      purl: ref,
      ...(licence && licence !== 'Unknown' && { licenses: [licenceEntry(licence)] }),
    })
    for (const [childName, child] of Object.entries(node.dependencies ?? {}))
      visit(childName, child, ref)
  }
  for (const [name, node] of Object.entries(project.dependencies ?? {})) visit(name, node, rootRef)

  return {
    bomFormat: 'CycloneDX',
    specVersion: '1.5',
    serialNumber: `urn:uuid:${serial}`,
    version: 1,
    metadata: {
      timestamp: now.toISOString(),
      tools: { components: [{ type: 'application', name: 'platform-ui scripts/sbom.mjs' }] },
      component: {
        type: 'library',
        'bom-ref': rootRef,
        ...(project.name.startsWith('@') && { group: project.name.split('/')[0] }),
        name: project.name.startsWith('@') ? project.name.split('/')[1] : project.name,
        version: project.version,
        purl: rootRef,
      },
    },
    components: [...components.values()].sort((a, b) => a.purl.localeCompare(b.purl)),
    dependencies: [rootRef, ...[...components.keys()].sort()].map((ref) => ({
      ref,
      dependsOn: [...(edges.get(ref) ?? [])].sort(),
    })),
  }
}

/** An SPDX expression goes in `expression`, a single id in `license.id`. */
const licenceEntry = (licence) =>
  /[\s()]/.test(licence) ? { expression: licence } : { license: { id: licence } }

const run = (args) =>
  JSON.parse(
    execFileSync('pnpm', args, {
      cwd: root,
      encoding: 'utf8',
      shell: process.platform === 'win32',
      maxBuffer: 256 * 1024 * 1024,
    }),
  )

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const outIndex = process.argv.indexOf('--out')
  const out = resolve(root, outIndex > 0 ? process.argv[outIndex + 1] : 'sbom')
  const licences = new Map()
  for (const [licence, pkgs] of Object.entries(run(['licenses', 'list', '--prod', '--json'])))
    for (const p of pkgs) for (const v of p.versions) licences.set(`${p.name}@${v}`, licence)
  const projects = run(['-r', 'list', '--prod', '--json', '--depth', 'Infinity']).filter(
    (p) => p.private === false,
  )
  mkdirSync(out, { recursive: true })
  for (const project of projects) {
    const file = join(
      out,
      `${project.name.replace(/^@/, '').replace('/', '-')}-${project.version}.cdx.json`,
    )
    const bom = buildBom(project, licences)
    writeFileSync(file, `${JSON.stringify(bom, null, 2)}\n`)
    console.log(`${file}: ${bom.components.length} components`)
  }
}
