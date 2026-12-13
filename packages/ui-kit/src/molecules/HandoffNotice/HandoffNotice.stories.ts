import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PHandoffNotice } from './index'

const meta = {
  title: 'Components/Molecules/HandoffNotice',
  component: PHandoffNotice,
  tags: ['autodocs', 'lifecycle:alpha', 'visual'],
  args: {},
} satisfies Meta<typeof PHandoffNotice>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PHandoffNotice },
    setup: () => ({ args }),
    template: `<PHandoffNotice><strong>Support AI</strong> is answering this chat<template #action><PButton label="Hand to my team" /></template></PHandoffNotice>`,
  }),
}
