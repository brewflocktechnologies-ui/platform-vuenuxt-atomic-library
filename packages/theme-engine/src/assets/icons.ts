import { ASSET_LIMITS } from './limits.js'
import { problem } from '../messages.js'
import type { Problem } from '../types.js'

export interface IconChoice {
  slot: string
  id: string
}

/** The collection an icon id belongs to (`i-lucide-inbox` is in `lucide`), or undefined when it is in none we know. */
export function collectionOf(id: string): string | undefined {
  return ASSET_LIMITS.icons.collections.find(
    (c) => id.startsWith(`i-${c}-`) && id.length > c.length + 3,
  )
}

export interface IconCheck {
  problems: Problem[]
  /** The ids to include in the build, so no whole collection is shipped. Sorted, without repeats. */
  used: string[]
  /** The choices that passed. */
  accepted: IconChoice[]
}

/** Checks the icon choices in a manifest: a known slot, and an id from a collection the kit has. */
export function checkIconManifest(icons: readonly IconChoice[] = []): IconCheck {
  const problems: Problem[] = []
  const accepted: IconChoice[] = []
  const slots = new Set<string>()
  icons.forEach((icon, i) => {
    const path = `assets.icons.${i}`
    let ok = true
    if (!(ASSET_LIMITS.icons.slots as readonly string[]).includes(icon.slot)) {
      problems.push(
        problem(
          'icon-slot-unknown',
          { slot: icon.slot, slots: ASSET_LIMITS.icons.slots.join(', ') },
          { path },
        ),
      )
      ok = false
    } else if (slots.has(icon.slot)) {
      problems.push(
        problem(
          'icon-slot-unknown',
          { slot: icon.slot, slots: 'one icon for each slot' },
          { path },
        ),
      )
      ok = false
    }
    if (!collectionOf(icon.id)) {
      problems.push(
        problem(
          'icon-collection-unknown',
          { id: icon.id, collections: ASSET_LIMITS.icons.collections.join(', ') },
          { path },
        ),
      )
      ok = false
    }
    if (ok) {
      slots.add(icon.slot)
      accepted.push({ slot: icon.slot, id: icon.id })
    }
  })
  return { problems, used: [...new Set(accepted.map((a) => a.id))].sort(), accepted }
}
