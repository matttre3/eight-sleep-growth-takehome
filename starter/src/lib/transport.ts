import { QUEUE_TTL, sanitizeEvent } from '../../shared/measurement.mjs'
import type { Envelope } from '../../shared/measurement.mjs'
export const OUTBOX_PREFIX = 'ss_event_v2:'
export type QueueStorage = Pick<Storage, 'length' | 'key' | 'getItem' | 'setItem' | 'removeItem'>
const priority = (event: Envelope) => event.event === 'add_to_cart' ? 100 : event.event === 'session_start' ? 90 : ['page_view', 'engagement'].includes(event.event) ? 80 : ['email_form_view', 'pricing_view'].includes(event.event) ? 70 : event.event === 'session_progress' ? 0 : event.event === 'scroll_depth' ? 10 : 40
type Queued = { event: Envelope; attempts: number; next: number; queued_at: number }
type Options = { storage: QueueStorage | null; fetcher?: typeof fetch; now?: () => number; timeoutMs?: number; retryMs?: number; random?: () => number; diagnose?: (reason: string) => void }

export function createTransport({ storage, fetcher = fetch, now = Date.now, timeoutMs = 5000, retryMs = 1000, random = Math.random, diagnose = () => {} }: Options) {
  const rows = new Map<string, Queued>()
  let stopped = false
  const inFlight = new Map<string, Promise<void>>()
  let timer: ReturnType<typeof setTimeout> | undefined
  function remove(id: string) { rows.delete(id); try { storage?.removeItem(OUTBOX_PREFIX + id); storage?.removeItem('ss_event_' + id) } catch { diagnose('storage_unavailable') } }
  function persist(row: Queued) { try { storage?.setItem(OUTBOX_PREFIX + row.event.event_id, JSON.stringify(row)); if (!storage) diagnose('storage_unavailable') } catch { diagnose('storage_unavailable') } }
  function restore() {
    try {
      const keys = Array.from({ length: storage?.length ?? 0 }, (_, i) => storage?.key(i)).filter((key): key is string => !!key && (key.startsWith(OUTBOX_PREFIX) || key.startsWith('ss_event_')))
      for (const key of keys) {
        try {
          let row = JSON.parse(storage!.getItem(key) ?? 'null') as Queued
          if (!key.startsWith(OUTBOX_PREFIX)) {
            const legacy = row as unknown as Envelope
            row = { event: legacy, attempts: 0, next: now(), queued_at: Date.parse(legacy.ts) }
            const migrated = sanitizeEvent(legacy, { now: now() }).event
            if (migrated) { row.event = migrated; persist(row); diagnose('legacy_queue_migrated') }
          }
          const checked = sanitizeEvent(row?.event, { now: now() })
          if (!checked.event || !Number.isFinite(row.queued_at) || !Number.isInteger(row.attempts) || row.attempts < 0 || row.attempts > 1000000 || row.queued_at > now() + 300000 || !Number.isFinite(row.next)) { storage?.removeItem(key); diagnose('invalid_queue_row'); continue }
          if (now() - row.queued_at > QUEUE_TTL) { remove(checked.event.event_id); diagnose('queue_expired'); continue }
          if (!rows.has(checked.event.event_id)) rows.set(checked.event.event_id, { ...row, event: checked.event })
        } catch { storage?.removeItem(key); diagnose('invalid_queue_row') }
      }
    } catch { diagnose('storage_unavailable') }
    while (rows.size > 200) {
      const expendable = [...rows.values()].sort((a, b) => priority(a.event) - priority(b.event) || a.queued_at - b.queued_at)[0]
      if (!expendable) break
      remove(expendable.event.event_id); diagnose('queue_overflow')
    }
  }
  function schedule() {
    if (timer) clearTimeout(timer)
    if (stopped || inFlight.size >= 2 || !rows.size) return
    const waiting = [...rows.values()].filter(row => !inFlight.has(row.event.event_id))
    if (!waiting.length) return
    const next = Math.min(...waiting.map(row => row.next))
    timer = setTimeout(() => { void pump() }, Math.max(0, next - now()))
  }
  async function deliver(row: Queued) {
    const controller = new AbortController()
    let timeout: ReturnType<typeof setTimeout> | undefined
    try {
      const response = await Promise.race([
        fetcher('/api/collect', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(row.event), keepalive: true, signal: controller.signal }),
        new Promise<never>((_, reject) => { timeout = setTimeout(() => { controller.abort(); reject(new Error('timeout')) }, timeoutMs) }),
      ])
      if (response.ok) { remove(row.event.event_id); return }
      if ([400, 410, 413, 415, 422].includes(response.status)) { diagnose('event_rejected'); remove(row.event.event_id); return }
      diagnose('temporary_http_error')
    } catch { diagnose(controller.signal.aborted ? 'request_timeout' : 'network_error') }
    finally { if (timeout) clearTimeout(timeout) }
    row.attempts++
    row.next = now() + Math.min(60000, retryMs * 2 ** Math.min(row.attempts - 1, 10)) * (1 + random() * .2)
    persist(row)
  }
  async function pump(): Promise<void> {
    if (stopped) return
    restore()
    for (const row of rows.values()) if (!inFlight.has(row.event.event_id) && now() - row.queued_at > QUEUE_TTL) { remove(row.event.event_id); diagnose('queue_expired') }
    for (const row of rows.values()) {
      if (inFlight.size >= 2) break
      if (inFlight.has(row.event.event_id) || row.next > now()) continue
      const operation = deliver(row).finally(() => {
        inFlight.delete(row.event.event_id)
        if (!stopped) { schedule(); void pump() }
      })
      inFlight.set(row.event.event_id, operation)
    }
    schedule()
    await Promise.all([...inFlight.values()])
  }
  function enqueue(event: Envelope) {
    const checked = sanitizeEvent(event, { now: now() })
    if (!checked.event) { diagnose(checked.error ?? 'invalid_event'); return false }
    if (!rows.has(event.event_id)) {
      if (rows.size >= 200) {
        const expendable = [...rows.values()].sort((a, b) => priority(a.event) - priority(b.event) || a.queued_at - b.queued_at)[0]
        diagnose('queue_overflow')
        if (expendable && priority(event) < priority(expendable.event)) return false
        if (expendable) remove(expendable.event.event_id)
      }
      const row = { event: checked.event, attempts: 0, next: now(), queued_at: now() }
      rows.set(event.event_id, row); persist(row)
    }
    void pump()
    return true
  }
  restore()
  schedule()
  return {
    enqueue,
    flush: pump,
    wake() { for (const row of rows.values()) row.next = now(); void pump() },
    forget(id: string) { rows.delete(id) },
    pending: () => [...rows.values()].map(row => row.event),
    stop() { stopped = true; if (timer) clearTimeout(timer) },
  }
}
