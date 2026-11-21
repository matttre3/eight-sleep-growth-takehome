type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** One random visitor ID, independent of email. Survives reloads when storage is available. */
export function createVisitorIdentity(storage: StorageLike | null, uuid: () => string = () => crypto.randomUUID()) {
  let cached = ''
  return () => {
    if (cached) return cached
    try {
      // Remove the starter's unnecessary copy of the raw email.
      storage?.removeItem('ss_email')
      const existing = storage?.getItem('ss_anon_id')
      if (existing && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(existing)) cached = existing
    } catch { /* Storage can be unavailable in private/blocked contexts. */ }
    if (!cached) {
      cached = uuid()
      try { storage?.setItem('ss_anon_id', cached) } catch { /* Retain the in-memory ID for this visit. */ }
    }
    return cached
  }
}
