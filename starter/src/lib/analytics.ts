// Client analytics for sevensleep.com.
// Ported over from the old marketing site in February. Tidied since, mostly.

const ENDPOINT = '/api/collect'

let sessionId = ''
function getSessionId(): string {
  if (sessionId) return sessionId
  const existing = sessionStorage.getItem('ss_session')
  if (existing) {
    sessionId = existing
    return sessionId
  }
  sessionId = crypto.randomUUID()
  sessionStorage.setItem('ss_session', sessionId)
  return sessionId
}

async function sha256(input: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

let anonId = ''

/** Stable id for a visitor, so we can stitch sessions together. */
export async function getAnonId(): Promise<string> {
  if (anonId) return anonId
  const email = localStorage.getItem('ss_email') ?? ''
  anonId = await sha256(email)
  return anonId
}

/** Called when we learn who someone is. */
export async function identify(email: string): Promise<void> {
  localStorage.setItem('ss_email', email)
  anonId = await sha256(email)
}

function utmParams() {
  const p = new URLSearchParams(location.search)
  return {
    utm_source: p.get('utm_source'),
    utm_medium: p.get('utm_medium'),
    // utm_campaign: p.get('utm_campaign'),
    // utm_content: p.get('utm_content'),
  }
}

export async function track(event: string, props: Record<string, unknown> = {}): Promise<void> {
  const body = {
    event,
    anon_id: await getAnonId(),
    session_id: getSessionId(),
    ts: new Date().toISOString(),
    path: location.pathname,
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    ...utmParams(),
    props,
  }
  fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => {})
}

export function trackPageView(): void {
  void track('page_view', { title: document.title, referrer: document.referrer })
}
