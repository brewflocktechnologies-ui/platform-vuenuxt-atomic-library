import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PTable } from './index'

const meta = {
  title: 'Components/Organisms/Table',
  component: PTable as never,
  tags: ['autodocs', 'lifecycle:alpha'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  args: {
    data: [{ name: 'Alex Morgan', role: 'Admin' }],
    columns: [
      { accessorKey: 'name', header: 'Name' },
      { accessorKey: 'role', header: 'Role' },
    ],
  },
  render: (args) => ({
    // PTable is generic with strict slot types that Storybook cannot express.
    components: { PTable: PTable as never },
    setup: () => ({ args }),
    template: '<PTable v-bind="args" />',
  }),
}

export const Empty: Story = {
  args: {
    data: [],
    columns: [
      { accessorKey: 'name', header: 'Name' },
      { accessorKey: 'role', header: 'Role' },
    ],
  },
  render: (args) => ({
    // PTable is generic with strict slot types that Storybook cannot express.
    components: { PTable: PTable as never },
    setup: () => ({ args }),
    template: '<PTable v-bind="args" />',
  }),
}

export const Loading: Story = {
  args: {
    data: [{ name: 'Alex Morgan', role: 'Admin' }],
    columns: [
      { accessorKey: 'name', header: 'Name' },
      { accessorKey: 'role', header: 'Role' },
    ],
    loading: true,
  },
  render: (args) => ({
    // PTable is generic with strict slot types that Storybook cannot express.
    components: { PTable: PTable as never },
    setup: () => ({ args }),
    template: '<PTable v-bind="args" />',
  }),
}
