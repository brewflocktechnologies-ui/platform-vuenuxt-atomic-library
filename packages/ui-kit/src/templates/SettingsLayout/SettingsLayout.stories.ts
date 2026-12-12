import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PAppShell } from '../AppShell'
import { PFormField } from '../../molecules/FormField'
import { PInput } from '../../atoms/Input'
import { PSettingsLayout } from './index'

const meta = {
  title: 'Components/Templates/SettingsLayout',
  component: PSettingsLayout,
  tags: ['autodocs', 'lifecycle:beta'],
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  render: () => ({
    components: { PAppShell, PSettingsLayout, PFormField, PInput },
    setup: () => ({
      nav: [
        { label: 'Profile', to: '/settings', active: true },
        { label: 'Notifications', to: '/settings/notifications' },
        { label: 'Saved replies', to: '/settings/replies' },
      ],
    }),
    template: `<PAppShell :brand="{ name: 'Acme Support' }">
      <PSettingsLayout title="Profile" description="How you appear to customers and teammates" :navigation="nav">
        <div class="flex max-w-md flex-col gap-4">
          <PFormField label="Display name" description="Shown next to your replies"><PInput model-value="Ada Lovelace" class="w-full" /></PFormField>
          <PFormField label="Email" required><PInput model-value="ada@example.com" class="w-full" /></PFormField>
        </div>
      </PSettingsLayout>
    </PAppShell>`,
  }),
}
