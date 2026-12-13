import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PFormDialog } from './index'
import { PFormField } from '../../molecules/FormField'
import { PInput } from '../../atoms/Input'

const meta = {
  title: 'Components/Organisms/FormDialog',
  component: PFormDialog,
  tags: ['autodocs', 'lifecycle:alpha', 'visual'],
  args: { open: true, title: 'Create an agent', submitLabel: 'Create agent' },
} satisfies Meta<typeof PFormDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PFormDialog, PFormField, PInput },
    setup: () => ({ args }),
    template: `<PFormDialog v-bind="args"><PFormField label="Agent name"><PInput placeholder="For example, onboarding agent" /></PFormField></PFormDialog>`,
  }),
}
