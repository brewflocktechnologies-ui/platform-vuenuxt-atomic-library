import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { useToast } from '@nuxt/ui/composables'
import { PButton } from '../../atoms/Button'
import { PInput } from '../../atoms/Input'
import { PPopover } from '../../atoms/Popover'
import { PBadge } from '../../atoms/Badge'
import { PModal } from '../Modal'
import { PThemeProvider } from './index'
// Demo themes: the engine's golden artefacts for three fictional tenants. They are plain JSON.
import bloomJson from '../../../../theme-engine/tests/__golden__/bloom.artifact.json'
import northstarJson from '../../../../theme-engine/tests/__golden__/northstar.artifact.json'
import trailheadJson from '../../../../theme-engine/tests/__golden__/trailhead.artifact.json'
import type { ThemeArtifactLike } from '../../theme'

const bloom = bloomJson as unknown as ThemeArtifactLike
const northstar = northstarJson as unknown as ThemeArtifactLike
const trailhead = trailheadJson as unknown as ThemeArtifactLike

const meta = {
  title: 'Components/Organisms/ThemeProvider',
  component: PThemeProvider as never,
  tags: ['autodocs', 'lifecycle:alpha'],
} satisfies Meta

export default meta
type Story = StoryObj

const tenants = [
  { id: 'northstar-scope', artifact: northstar, name: 'Northstar' },
  { id: 'trailhead-scope', artifact: trailhead, name: 'Trailhead' },
  { id: 'bloom-scope', artifact: bloom, name: 'Bloom' },
]

/** Three tenants on one page. Each one has its own colours, radius and font. */
export const ThreeTenantsSideBySide: Story = {
  render: () => ({
    components: { PThemeProvider, PButton, PInput, PBadge },
    setup: () => ({ tenants }),
    template: `
      <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
        <PThemeProvider
          v-for="t in tenants"
          :key="t.id"
          :id="t.id"
          :artifact="t.artifact"
          mode="light"
          class="flex flex-col gap-3 rounded-lg border border-default p-4"
        >
          <h3 class="font-semibold text-highlighted">{{ t.name }}</h3>
          <PBadge label="Open" />
          <PInput placeholder="Search conversations" aria-label="Search conversations" />
          <PButton :label="'Send reply'" :data-tenant="t.id" />
        </PThemeProvider>
      </div>`,
  }),
}

/** A dark scope in a light page, and a light scope in a dark one. Neither changes the page. */
export const DarkScopeInsideLightPage: Story = {
  render: () => ({
    components: { PThemeProvider, PButton, PInput },
    setup: () => ({ northstar, bloom }),
    template: `
      <div class="flex flex-col gap-4">
        <PButton label="Page button" />
        <PThemeProvider id="dark-scope" :artifact="northstar" mode="dark" class="flex flex-col gap-3 rounded-lg border border-default p-4">
          <p class="text-muted">This part is dark.</p>
          <PInput placeholder="Write a note" aria-label="Write a note" />
          <PButton label="Save note" />
        </PThemeProvider>
        <PThemeProvider id="light-scope" :artifact="bloom" mode="light" class="flex flex-col gap-3 rounded-lg border border-default p-4">
          <p class="text-muted">This part is light.</p>
          <PButton label="Save note" />
        </PThemeProvider>
      </div>`,
  }),
}

/** A dialog, a popover and a toast opened inside a scope follow that scope's theme and mode. */
export const DialogInsideScope: Story = {
  render: () => ({
    components: { PThemeProvider, PButton, PModal, PPopover },
    setup() {
      const toast = useToast()
      return {
        northstar,
        notify: () => toast.add({ title: 'Reply sent', color: 'primary' }),
      }
    },
    template: `
      <PThemeProvider id="dialog-scope" :artifact="northstar" mode="dark" class="flex flex-col gap-3 rounded-lg border border-default p-4">
        <PModal title="Close this conversation" description="The customer is told it is resolved.">
          <PButton label="Open dialog" />
          <template #footer>
            <PButton label="Close conversation" />
          </template>
        </PModal>
        <PPopover>
          <PButton label="Open popover" variant="outline" />
          <template #content>
            <div class="p-4"><PButton label="Assign to me" /></div>
          </template>
        </PPopover>
        <PButton label="Show toast" variant="soft" @click="notify" />
      </PThemeProvider>`,
  }),
}
