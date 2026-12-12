import { onScopeDispose, readonly, ref, type Ref } from 'vue'

/**
 * One shared clock for everything that shows time passing (relative timestamps, SLA timers).
 * A single interval serves all consumers, and it stops while the tab is hidden.
 */
const now = ref(Date.now())
const subscribers = new Map<number, number>() // interval -> consumer count
let timer: ReturnType<typeof setInterval> | undefined
let currentInterval = 0

function schedule() {
  if (timer) clearInterval(timer)
  timer = undefined
  currentInterval = 0
  if (subscribers.size === 0 || (typeof document !== 'undefined' && document.hidden)) return
  currentInterval = Math.min(...subscribers.keys())
  timer = setInterval(() => {
    now.value = Date.now()
  }, currentInterval)
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) now.value = Date.now()
    schedule()
  })
}

/** Milliseconds since the epoch, updated every `intervalMs` while any component is using it. */
export function useNow(intervalMs = 1000): Readonly<Ref<number>> {
  subscribers.set(intervalMs, (subscribers.get(intervalMs) ?? 0) + 1)
  now.value = Date.now()
  schedule()
  onScopeDispose(() => {
    const n = (subscribers.get(intervalMs) ?? 1) - 1
    if (n <= 0) subscribers.delete(intervalMs)
    else subscribers.set(intervalMs, n)
    schedule()
  })
  return readonly(now)
}
