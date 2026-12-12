export { PREFIX } from './constants'
export * from './atoms'
export * from './molecules'
export * from './organisms'
export * from './templates'
export { components, type ComponentName } from './components'
export { PlatformUI, platformUiOptionsKey, type PlatformUIOptions } from './plugin'
export { useNow } from './composables/useNow'
export { deprecate } from './deprecate'
export { usePageAnnouncer, type PageAnnouncerOptions } from './composables/usePageAnnouncer'
export {
  announce,
  mountAnnouncer,
  useAnnouncer,
  ASSERTIVE_INTERVAL_MS,
  type Politeness,
} from './composables/useAnnouncer'
export { useMessages, format as formatMessage } from './composables/useMessages'
export { usePlatformToast, type PlatformToast } from './composables/usePlatformToast'
export { defaultMessages, type MessageKey } from './messages'
export * from './theme'
export {
  useShortcuts,
  listShortcuts,
  displayKeys,
  type ShortcutDefinition,
} from './composables/useShortcuts'
export type * from './types'
