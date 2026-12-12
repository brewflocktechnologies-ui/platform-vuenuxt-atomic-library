import { addons } from 'storybook/manager-api'

/**
 * Shows each component's lifecycle in the sidebar: usage pages read "Usage (beta)".
 * The stage comes from the story tag `lifecycle:<stage>`; the docs gate keeps it equal to components.meta.json.
 */
addons.setConfig({
  sidebar: {
    renderLabel: (item) => {
      const stage =
        item.type === 'docs' || item.type === 'story'
          ? item.tags?.find((t: string) => t.startsWith('lifecycle:'))?.slice(10)
          : undefined
      return stage && item.name === 'Usage' ? `Usage (${stage})` : item.name
    },
  },
})
