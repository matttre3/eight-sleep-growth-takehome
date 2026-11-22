import { createVisitorIdentity } from './identity'
import { createSessionManager } from './session'
import { createTransport, OUTBOX_PREFIX } from './transport'
import { ENGAGEMENT_MS, MEANINGFUL_EVENTS, SCROLL_STEPS, sanitizeEvent } from '../../shared/measurement.mjs'
import type { Attribution, Envelope, EventName } from '../../shared/measurement.mjs'
import { EXPERIMENT_ENABLED, getVariant, PRICING_EXPERIMENT, previewVariant } from './experiment'

export type Context = { schema_version: 2; anon_id: string; session_id: string; attribution: Attribution }
const previewContext: Context | null = previewVariant(location.search, import.meta.env.DEV) ? {
  schema_version: 2, anon_id: crypto.randomUUID(), session_id: crypto.randomUUID(),
  attribution: { source: 'preview', medium: 'none', channel: 'other' },
} : null
const diagnostics: Record<string, number> = {}
function diagnose(reason: string) {
  diagnostics[reason] = (diagnostics[reason] ?? 0) + 1
  if (diagnostics[reason] === 1) console.warn(`[analytics] ${reason}`)
}
let storage: Storage | null = null
try { storage = localStorage } catch { /* Memory-only operation is disclosed through diagnostics. */ }
const identity = createVisitorIdentity(storage)
const sessions = createSessionManager({ storage })
const transport = createTransport({ storage, diagnose })
const pageViewId = crypto.randomUUID()
let pageViewSent = false
let activeMeasurement: { sessionId: string; engage: (reason: string) => void } | undefined

async function locked<T>(operation: () => T): Promise<T> {
  if (navigator.locks) return navigator.locks.request('seven-sleep-measurement', operation)
  return operation()
}
function envelope(context: Context, event: EventName, props: Record<string, unknown>, eventId: string = crypto.randomUUID()): Envelope {
  return { ...context, event_id: eventId, event, ts: new Date().toISOString(), path: '/', props }
}
export async function getVisitorContext(): Promise<Context> {
  // Even a locally submitted preview form cannot join a real experiment visitor.
  if (previewContext) return previewContext
  return locked(() => {
    const { session, isNew } = sessions.current(document.visibilityState === 'visible' && document.hasFocus())
    const context: Context = { schema_version: 2, anon_id: identity(), session_id: session.id, attribution: session.attribution }
    if (isNew) transport.enqueue({ ...envelope(context, 'session_start', {}, session.id), ts: new Date(session.started_at).toISOString() })
    return context
  })
}
export async function getAnonId() { return (await getVisitorContext()).anon_id }
// Synchronous identity lookup lets React paint the assigned UI on its first render.
// Without persistent identity, show control and exclude this browser from the test.
export function getExperimentVisitor() {
  const anonId = identity()
  try { return { anonId, persistent: !!storage && storage.getItem('ss_anon_id') === anonId } }
  catch { return { anonId, persistent: false } }
}
const experimentRecorded = new Set<string>()
export async function trackExperiment(event: 'experiment_eligible' | 'experiment_exposure') {
  if (!EXPERIMENT_ENABLED || previewContext) return
  const visitor = getExperimentVisitor()
  if (!visitor.persistent || experimentRecorded.has(event)) return
  experimentRecorded.add(event)
  const ts = new Date().toISOString()
  const context = await getVisitorContext()
  const body = envelope(context, event, { experiment: PRICING_EXPERIMENT, variant: getVariant(PRICING_EXPERIMENT, context.anon_id) }, await stableId(context.anon_id, `${PRICING_EXPERIMENT}:${event}`))
  body.ts = ts
  if (!transport.enqueue(body)) experimentRecorded.delete(event)
}
async function stableId(sessionId: string, key: string) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${sessionId}:${key}`))).slice(0, 16)
  bytes[6] = bytes[6] & 15 | 64; bytes[8] = bytes[8] & 63 | 128
  const hex = [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}
export async function track(event: Exclude<EventName, 'email_capture' | 'session_start' | 'page_view' | 'session_progress'>, props: Record<string, unknown> = {}): Promise<void> {
  if (previewContext) return
  const context = await getVisitorContext()
  const body = envelope(context, event, props)
  const checked = sanitizeEvent(body)
  if (!checked.event) { diagnose(checked.error ?? 'invalid_event'); return }
  transport.enqueue(checked.event)
  if (MEANINGFUL_EVENTS.includes(event)) {
    if (activeMeasurement?.sessionId === context.session_id) activeMeasurement.engage('interaction')
    else transport.enqueue(envelope(context, 'engagement', { reason: 'interaction' }, await stableId(context.session_id, 'engagement')))
  }
}
export async function trackExposure(event: 'email_form_view' | 'pricing_view', props: Record<string, unknown> = {}) {
  if (previewContext) return
  const context = await getVisitorContext()
  transport.enqueue(envelope(context, event, props, await stableId(context.session_id, `${event}:${props.placement ?? ''}`)))
}
export function getAnalyticsDiagnostics() { return { counts: { ...diagnostics }, queued: transport.pending().length, persistent: !!storage && !diagnostics.storage_unavailable } }

export function startPageMeasurement() {
  if (previewContext) return () => {}
  let stopped = false, context: Context | undefined, pageId = pageViewId, activeMs = 0, maxScroll = 0, sequence = 0, engaged = false
  let last = performance.now(), foreground = document.visibilityState === 'visible' && document.hasFocus(), lastProgress = 0, lastReported = ''
  const emitted = new Set<number>()
  const isForeground = () => document.visibilityState === 'visible' && document.hasFocus()
  function settle() {
    const next = performance.now()
    if (foreground) activeMs += Math.min(2000, Math.max(0, next - last))
    last = next
    foreground = isForeground()
  }
  function progress() {
    if (!context) return
    const snapshot = `${Math.floor(activeMs)}:${maxScroll}`
    if (snapshot === lastReported) return
    lastReported = snapshot
    transport.enqueue(envelope(context, 'session_progress', { page_id: pageId, sequence: ++sequence, active_ms: Math.min(86400000, Math.floor(activeMs)), scroll_percent: maxScroll }))
  }
  async function engage(reason: string) {
    if (!context || engaged) return
    engaged = true
    const captured = context
    transport.enqueue(envelope(captured, 'engagement', { reason }, await stableId(captured.session_id, 'engagement')))
  }
  async function ensureContext() {
    const current = await getVisitorContext()
    if (stopped) return
    if (context?.session_id !== current.session_id) {
      const changingSession = !!context
      progress()
      context = current; pageId = changingSession ? crypto.randomUUID() : pageViewId; activeMs = 0; maxScroll = 0; sequence = 0; engaged = false; emitted.clear(); lastReported = ''
    }
    activeMeasurement = { sessionId: current.session_id, engage: reason => { void engage(reason) } }
    if (!pageViewSent) { pageViewSent = true; transport.enqueue(envelope(current, 'page_view', { page_id: pageViewId }, pageViewId)) }
  }
  function scroll() {
    if (!context || !isForeground()) return
    const height = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)
    const percent = Math.min(100, Math.floor((window.scrollY + window.innerHeight) / Math.max(height, 1) * 100))
    maxScroll = Math.max(maxScroll, percent)
    for (const step of SCROLL_STEPS) if (maxScroll >= step && !emitted.has(step)) {
      emitted.add(step)
      const captured = context
      void stableId(captured.session_id, `scroll:${step}`).then(id => transport.enqueue(envelope(captured, 'scroll_depth', { percent: step }, id)))
    }
  }
  function visibility() { settle(); progress(); if (foreground) void ensureContext() }
  function exit() { settle(); progress(); sendPending() }
  void ensureContext().then(scroll)
  const interval = window.setInterval(() => {
    settle()
    if (!foreground) return
    void ensureContext().then(() => { scroll(); if (activeMs >= ENGAGEMENT_MS) void engage('active_time') })
    if (performance.now() - lastProgress >= 15000) { progress(); lastProgress = performance.now() }
  }, 1000)
  window.addEventListener('scroll', scroll, { passive: true })
  document.addEventListener('visibilitychange', visibility)
  window.addEventListener('focus', visibility)
  window.addEventListener('blur', visibility)
  window.addEventListener('pagehide', exit)
  window.addEventListener('pageshow', visibility)
  return () => {
    stopped = true; window.clearInterval(interval); progress()
    window.removeEventListener('scroll', scroll); document.removeEventListener('visibilitychange', visibility)
    window.removeEventListener('focus', visibility); window.removeEventListener('blur', visibility)
    window.removeEventListener('pagehide', exit); window.removeEventListener('pageshow', visibility)
    if (activeMeasurement?.sessionId === context?.session_id) activeMeasurement = undefined
  }
}
function sendPending() {
  let budget = 48000
  for (const event of transport.pending()) {
    const body = JSON.stringify(event), size = new TextEncoder().encode(body).length
    if (size > budget) continue
    budget -= size
    try { navigator.sendBeacon?.('/api/collect', new Blob([body], { type: 'application/json' })) } catch { diagnose('beacon_failed') }
  }
}
window.addEventListener('online', () => transport.wake())
window.addEventListener('storage', event => { if (event.key?.startsWith(OUTBOX_PREFIX) && event.newValue === null) transport.forget(event.key.slice(OUTBOX_PREFIX.length)) })
