// The list of components comes from the kit itself, so names and descriptions are never copied by hand.
import doc from '@brewflocktechnologies-ui/ui-kit/components.json'

export const layers = [
  { layer: 'atom', label: 'Atoms', path: '/atoms' },
  { layer: 'molecule', label: 'Molecules', path: '/molecules' },
  { layer: 'organism', label: 'Organisms', path: '/organisms' },
  { layer: 'template', label: 'Templates', path: '/templates' },
]

export const inLayer = (layer: unknown) => doc.components.filter((c) => c.layer === layer)

export const find = (name: string) => doc.components.find((c) => c.name === name)
