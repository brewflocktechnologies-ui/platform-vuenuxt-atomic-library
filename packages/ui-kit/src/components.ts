import { PButton } from './atoms/Button'

/** Every kit component by its registered name. The resolver and the global registration both read this. */
export const components: { readonly PButton: typeof PButton } = { PButton }

export type ComponentName = keyof typeof components
