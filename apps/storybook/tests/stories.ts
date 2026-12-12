import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export interface StoryEntry {
  id: string
  title: string
  name: string
  type: 'story' | 'docs'
  tags: string[]
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'storybook-static')

/** Every story in the built Storybook (run `pnpm build` first). */
export function readStories(): StoryEntry[] {
  const index = JSON.parse(readFileSync(join(root, 'index.json'), 'utf8')) as {
    entries: Record<string, StoryEntry>
  }
  return Object.values(index.entries).filter((e) => e.type === 'story')
}

export const modes = ['light', 'dark'] as const
export type Mode = (typeof modes)[number]

export const storyUrl = (id: string, mode: Mode, extra = '') =>
  `/iframe.html?id=${id}&viewMode=story&globals=mode:${mode}${extra}`
