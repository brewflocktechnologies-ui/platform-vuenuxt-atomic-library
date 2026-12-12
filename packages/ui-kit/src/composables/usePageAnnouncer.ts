import { announce } from './useAnnouncer'
import { useMessages } from './useMessages'

export interface PageAnnouncerOptions {
  /** Appended to the page title, for example " · Platform". */
  titleSuffix?: string
  /** The id of the main landmark that receives focus. Default `main-content`. */
  mainId?: string
}

/**
 * A single-page app does not reload, so the browser says nothing when the page changes. Call
 * `announcePage('Settings')` from the router's `afterEach`: it sets the document title, tells screen readers
 * the new page, and moves focus to the main area so the next Tab starts there.
 */
export function usePageAnnouncer(options: PageAnnouncerOptions = {}) {
  const { t } = useMessages()
  return {
    announcePage(title: string) {
      document.title = `${title}${options.titleSuffix ?? ''}`
      announce(t('shell.navigated', { title }))
      document.getElementById(options.mainId ?? 'main-content')?.focus({ preventScroll: true })
    },
  }
}
