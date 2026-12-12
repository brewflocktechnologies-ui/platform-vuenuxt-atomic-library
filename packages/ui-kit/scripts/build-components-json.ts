import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildComponentsJson } from './components-json.ts'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
mkdirSync(dist, { recursive: true })
const json = buildComponentsJson()
writeFileSync(join(dist, 'components.json'), `${JSON.stringify(json, null, 2)}\n`)
copyFileSync(join(root, 'components.schema.json'), join(dist, 'components.schema.json'))
console.log(`Wrote dist/components.json (${json.components.length} components)`)
