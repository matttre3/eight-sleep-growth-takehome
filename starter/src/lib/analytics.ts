import { createVisitorIdentity } from './identity'

const ENDPOINT = '/api/collect'
const OUTBOX_PREFIX = 'ss_event_'
let sessionId = ''
let visitorIdentity: ReturnType<typeof createVisitorIdentity> | undefined
function getSessionId(): string {
  if (sessionId) return sessionId
  try { sessionId = sessionStorage.getItem('ss_session') ?? '' } catch { /* In-memory fallback. */ }
  if (!sessionId) {
    sessionId = crypto.randomUUID()
    try { sessionStorage.setItem('ss_session', sessionId) } catch { /* In-memory fallback. */ }
  }
  return sessionId
}
export async function getAnonId(): Promise<string> {
  if (!visitorIdentity) {
    let storage: Storage | null = null
    try { storage = localStorage } catch { /* In-memory fallback. */ }
    visitorIdentity = createVisitorIdentity(storage)
  }
  return visitorIdentity()
}
export async function getVisitorContext() { return { anon_id: await getAnonId(), session_id: getSessionId() } }

function attribution() {
  const params = new URLSearchParams(location.search)
  return Object.fromEntries(['utm_source', 'utm_medium'].flatMap((key) => {
    const value = params.get(key)?.trim()
    return value && /^[a-z0-9._ -]{1,100}$/i.test(value) ? [[key, value]] : []
  }))
}

type Event = { event_id: string; event: string; anon_id: string; session_id: string; ts: string; path: string; props: Record<string, unknown> }
const pending = new Map<string, Event>()
let sending: Promise<void> | undefined
function restorePending() {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (!key?.startsWith(OUTBOX_PREFIX)) continue
      try {
        const event = JSON.parse(localStorage.getItem(key) ?? 'null')
        if (event?.event_id && ['page_view', 'add_to_cart'].includes(event.event)) pending.set(event.event_id, event)
      } catch { localStorage.removeItem(key) }
    }
  } catch { /* Events remain available in memory if storage is blocked. */ }
}
function flush(): Promise<void> {
  if (sending) return sending
  sending = (async () => {
    restorePending()
    for (const [id, event] of pending) {
      try {
        const response = await fetch(ENDPOINT, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(event), keepalive: true })
        if (!response.ok && ![400, 413, 415].includes(response.status)) break
        pending.delete(id)
        try { localStorage.removeItem(OUTBOX_PREFIX + id) } catch { /* In-memory fallback. */ }
      } catch { break }
    }
  })().finally(() => { sending = undefined })
  return sending
}

export async function track(event: string, props: Record<string, unknown> = {}): Promise<void> {
  const body: Event = { event_id: crypto.randomUUID(), event, ...await getVisitorContext(), ts: new Date().toISOString(), path: location.pathname, ...attribution(), props }
  pending.set(body.event_id, body)
  // One storage key per event avoids tabs overwriting a shared queue.
  try { localStorage.setItem(OUTBOX_PREFIX + body.event_id, JSON.stringify(body)) } catch { /* In-memory fallback. */ }
  await flush()
}
export function trackPageView(): void { void track('page_view') }

window.addEventListener('online', () => { void flush() })
window.addEventListener('pagehide', () => {
  for (const event of pending.values()) {
    // Retain queued events until an acknowledged request; the server deduplicates retries.
    navigator.sendBeacon?.(ENDPOINT, new Blob([JSON.stringify(event)], { type: 'application/json' }))
  }
})
window.addEventListener('storage', (event) => {
  if (event.key?.startsWith(OUTBOX_PREFIX) && event.newValue === null) pending.delete(event.key.slice(OUTBOX_PREFIX.length))
})
