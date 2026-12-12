import type { DefineComponent } from 'vue'
import type { ButtonProps } from '@nuxt/ui'
import Impl from './IconButton.vue'

export type IconButtonProps = Omit<
  ButtonProps,
  'label' | 'icon' | 'square' | 'leading' | 'leadingIcon' | 'trailing' | 'trailingIcon'
> & {
  /** What the button does. It becomes the accessible name and the tooltip. Required, because there is no visible text. */
  label: string
  icon: string
}

/** An icon-only UButton with a required accessible name and a tooltip. Defaults to Nuxt UI's neutral ghost button. */
export const PIconButton = Impl as unknown as DefineComponent<IconButtonProps>
