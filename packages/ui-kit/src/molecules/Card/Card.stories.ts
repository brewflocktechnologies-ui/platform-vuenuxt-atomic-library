import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PCard } from './index'

const meta = {
  title: 'Components/Molecules/Card',
  component: PCard as never,
  tags: ['autodocs', 'lifecycle:alpha'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  args: {},
  render: (args) => ({
    components: { PCard },
    setup: () => ({ args }),
    template: '<PCard v-bind="args">Body</PCard>',
  }),
}

/** Header, body and footer, and the plain card, for the tenant matrix. */
export const TenantMatrix: Story = {
  name: 'Tenant matrix',
  tags: ['visual'],
  render: () => ({
    components: { PCard },
    template: `<div class="flex flex-wrap items-start gap-4" data-matrix="card">
      <PCard class="w-72">Body only. A card holds a short piece of content.</PCard>
      <PCard class="w-72">
        <template #header><strong>Header</strong></template>
        Body with a header and a footer.
        <template #footer>Footer</template>
      </PCard>
      <PCard class="w-72" variant="outline">Outline variant</PCard>
      <PCard class="w-72" variant="soft">Soft variant</PCard>
      <PCard class="w-72" variant="subtle">Subtle variant</PCard>
    </div>`,
  }),
}
