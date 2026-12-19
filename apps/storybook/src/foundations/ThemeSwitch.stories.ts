import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { nextTick, ref } from 'vue'
import { PBadge, PButton, PCard, PInput, PThemeProvider } from '@brewflocktechnologies-ui/ui-kit'
import bloom from '../../../../packages/theme-engine/tests/__golden__/bloom.artifact.json'
import northstar from '../../../../packages/theme-engine/tests/__golden__/northstar.artifact.json'

const meta = {
  title: 'Foundations/Theme switch',
  parameters: {
    docs: {
      description: {
        component:
          'A page of controls in a scoped theme. `tests/theme-switch.spec.ts` flips its mode and its theme 200 times and measures how long the next frame takes. It is a budget, not a demo.',
      },
    },
  },
} satisfies Meta
export default meta

/** Resolves after the browser has painted what the last change caused. */
const nextPaint = () =>
  new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  )

export const Switching: StoryObj = {
  render: () => ({
    components: { PThemeProvider, PButton, PBadge, PCard, PInput },
    setup() {
      const artifact = ref<unknown>(northstar)
      const mode = ref<'light' | 'dark'>('light')
      let otherTheme = false
      // The spec calls these. Each one returns how long it took from the change to the paint after it.
      const timed = async (change: () => void) => {
        const start = performance.now()
        change()
        await nextTick()
        await nextPaint()
        return performance.now() - start
      }
      ;(window as unknown as { __themeSwitch: unknown }).__themeSwitch = {
        mode: () => timed(() => (mode.value = mode.value === 'light' ? 'dark' : 'light')),
        theme: () =>
          timed(() => {
            otherTheme = !otherTheme
            artifact.value = otherTheme ? bloom : northstar
          }),
      }
      return { artifact, mode }
    },
    template: `<PThemeProvider id="switch-scope" :artifact="artifact" :mode="mode">
      <div class="grid grid-cols-2 gap-3 p-3 md:grid-cols-4" data-switch-page>
        <PCard v-for="n in 24" :key="n">
          <div class="flex flex-col gap-2">
            <PBadge color="info" variant="subtle">Card {{ n }}</PBadge>
            <PInput placeholder="Name" />
            <div class="flex gap-2"><PButton>Save</PButton><PButton variant="outline" color="neutral">Cancel</PButton></div>
          </div>
        </PCard>
      </div>
    </PThemeProvider>`,
  }),
}
