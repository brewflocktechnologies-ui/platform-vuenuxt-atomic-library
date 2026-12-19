import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { PTextField } from './index'

const meta = {
  title: 'Components/Molecules/TextField',
  component: PTextField,
  tags: ['autodocs', 'lifecycle:alpha'],
  args: { label: 'Email', type: 'email', placeholder: 'you@example.com' },
} satisfies Meta<typeof PTextField>

export default meta
type Story = StoryObj<typeof meta>

const one =
  (extra = '') =>
  (args: Record<string, unknown>) => ({
    components: { PTextField },
    setup: () => ({ args, value: ref(String(args.modelValue ?? '')) }),
    template: `<div class="w-80"><PTextField v-bind="args" v-model="value" ${extra} /></div>`,
  })

export const Default: Story = { render: one() }

export const WithHint: Story = {
  args: { hint: 'We reply to this address' },
  render: one(),
}

export const Required: Story = {
  args: { required: true, hint: 'We need this to sign you in' },
  render: one(),
}

export const Invalid: Story = {
  args: { modelValue: 'ada@', error: 'Enter an email address, such as ada@example.com' },
  render: one(),
}

export const Disabled: Story = {
  args: { modelValue: 'ada@example.com', disabled: true, hint: 'Ask an admin to change this' },
  render: one(),
}

export const LongText: Story = {
  args: {
    label:
      'The name that appears on every invoice, receipt and statement we send to your customers',
    modelValue: 'A very long company name that does not fit on one line of the field Ltd.',
    hint: 'This is a long hint so you can see how the field wraps when the words do not fit on a single line.',
  },
  render: one(),
}

export const Sizes: Story = {
  render: (args) => ({
    components: { PTextField },
    setup: () => ({ args }),
    template: `<div class="flex w-80 flex-col gap-4">
      <PTextField v-for="size in ['xs', 'sm', 'md', 'lg', 'xl']" :key="size" v-bind="args" :label="'Size ' + size" :size="size" />
    </div>`,
  }),
}

/** Every state of the field in one frame, for the tenant matrix. */
export const TenantMatrix: Story = {
  name: 'Tenant matrix',
  tags: ['visual'],
  render: () => ({
    components: { PTextField },
    mounted() {
      ;(this.$refs.focused as { focus: () => void }).focus()
    },
    template: `<div class="grid w-[44rem] max-w-full grid-cols-1 gap-4 sm:grid-cols-2" data-matrix="text-field">
      <PTextField label="Default" placeholder="Placeholder" />
      <PTextField label="With a value" model-value="Ada Lovelace" />
      <PTextField ref="focused" label="Focused" hint="The focus ring follows the tenant" />
      <PTextField label="Required" required hint="Shown with an asterisk" />
      <PTextField label="Invalid" model-value="ada@" error="Enter an email address, such as ada@example.com" />
      <PTextField label="Disabled" model-value="Read only for you" disabled />
      <PTextField label="Small" size="sm" model-value="Small" />
      <PTextField label="Large" size="lg" model-value="Large" />
    </div>`,
  }),
}
