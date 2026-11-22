import { isUuid, parseAttribution, sanitizeAttribution, SESSION_TIMEOUT } from '../../shared/measurement.mjs'
import type { Attribution } from '../../shared/measurement.mjs'
export type Session = { id: string; started_at: number; last_activity_at: number; attribution: Attribution }
export const SESSION_KEY = 'ss_session_v2'
type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
export function createSessionManager({ storage, now = Date.now, uuid = () => crypto.randomUUID(), landing = () => parseAttribution(location.search, document.referrer, location.origin) }: { storage: StorageLike | null; now?: () => number; uuid?: () => string; landing?: () => Attribution }) {
  let cached: Session | undefined
  return {
    current(touch = true) {
      const time = now()
      let session = cached
      try {
        const stored = JSON.parse(storage?.getItem(SESSION_KEY) ?? 'null')
        if (stored && isUuid(stored.id) && Number.isFinite(stored.started_at) && Number.isFinite(stored.last_activity_at) && stored.started_at <= stored.last_activity_at && stored.last_activity_at <= time + 300000) session = { ...stored, attribution: sanitizeAttribution(stored.attribution) }
        storage?.removeItem('ss_session')
      } catch { /* Keep the in-memory session if storage cannot be read. */ }
      const isNew = !session || time - session.last_activity_at >= SESSION_TIMEOUT
      if (isNew) session = { id: uuid(), started_at: time, last_activity_at: time, attribution: landing() }
      const current = session!
      const shouldWrite = isNew || touch && time - current.last_activity_at >= 5000
      if (touch) current.last_activity_at = Math.max(current.last_activity_at, time)
      cached = current
      if (shouldWrite) try { storage?.setItem(SESSION_KEY, JSON.stringify(current)) } catch { /* Best-effort cross-tab continuity. */ }
      return { session: current, isNew }
    },
  }
}
