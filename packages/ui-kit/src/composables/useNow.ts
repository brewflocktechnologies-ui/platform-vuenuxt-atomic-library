import { onScopeDispose, readonly, ref, type Ref } from 'vue'

/** The one shared clock of a browser tab. It is created on first use in the browser and never on a server. */
interface Clock {
  now: Ref<number>
  subscribers: Map<number, number> // interval -> consumer count
  timer: ReturnType<typeof setInterval> | undefined
}

let clock: Clock | undefined

function schedule(c: Clock) {
  if (c.timer) clearInterval(c.timer)
  c.timer = undefined
  if (c.subscribers.size === 0 || document.hidden) return
  c.timer = setInterval(
    () => {
      c.now.value = Date.now()
    },
    Math.min(...c.subscribers.keys()),
  )
}

function browserClock(): Clock {
  if (clock) return clock
  const c: Clock = { now: ref(Date.now()), subscribers: new Map(), timer: undefined }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) c.now.value = Date.now()
    schedule(c)
  })
  clock = c
  return c
}

/**
 * Milliseconds since the epoch, updated every `intervalMs` while any component is using it. In the browser one
 * interval serves every consumer and it stops while the tab is hidden. On a server it returns the time once and
 * starts no timer, so a render can never leave one running.
 */
export function useNow(intervalMs = 1000): Readonly<Ref<number>> {
  if (typeof document === 'undefined') return readonly(ref(Date.now()))
  const c = browserClock()
  c.subscribers.set(intervalMs, (c.subscribers.get(intervalMs) ?? 0) + 1)
  c.now.value = Date.now()
  schedule(c)
  onScopeDispose(() => {
    const n = (c.subscribers.get(intervalMs) ?? 1) - 1
    if (n <= 0) c.subscribers.delete(intervalMs)
    else c.subscribers.set(intervalMs, n)
    schedule(c)
  })
  return readonly(c.now)
}
