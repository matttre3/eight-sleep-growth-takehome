import { appendFile, mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
export function validateSubscription(input) {
  if (!input || typeof input !== 'object' || typeof input.email !== 'string') return null
  const email = input.email.trim().toLowerCase()
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null
  if (!uuidPattern.test(input.anon_id ?? '') || !uuidPattern.test(input.session_id ?? '')) return null
  if (!['after_features', 'after_pricing', 'footer'].includes(input.placement) || input.consent !== true) return null
  return { email, anon_id: input.anon_id, session_id: input.session_id, placement: input.placement, subscription: input.placement === 'footer' ? 'sleep_tips' : 'product_updates' }
}

async function readLines(path) {
  try { return (await readFile(path, 'utf8')).split('\n').filter(Boolean).map((line) => JSON.parse(line)) }
  catch (error) { if (error.code === 'ENOENT') return []; throw error }
}

/** Local take-home storage, separate from analytics. Serializes concurrent submissions. */
export function createSubscriptionStore(directory) {
  let ready
  let queue = Promise.resolve()
  const contacts = new Map()
  const recorded = new Set()
  const subscriptions = join(directory, 'subscribers.jsonl')
  const events = join(directory, 'events.jsonl')
  async function initialize() {
    await mkdir(directory, { recursive: true })
    for (const contact of await readLines(subscriptions)) {
      // Earlier prototype signups were sleep-tip subscriptions, never product-update consent.
      const normalized = { ...contact, subscription: contact.subscription ?? 'sleep_tips' }
      contacts.set(`${normalized.email}:${normalized.subscription}`, normalized)
    }
    for (const event of await readLines(events)) if (event.event === 'email_capture') recorded.add(event.props?.capture_id)
  }
  return (input) => {
    const operation = queue.then(async () => {
      await (ready ??= initialize())
      const contactKey = `${input.email}:${input.subscription}`
      let contact = contacts.get(contactKey)
      const created = !contact
      if (!contact) {
        contact = { ...input, capture_id: randomUUID(), subscribed_at: new Date().toISOString(), consent_version: input.subscription === 'sleep_tips' ? 'sleep-tips-v1' : 'drift-updates-v1' }
        await appendFile(subscriptions, JSON.stringify(contact) + '\n', { mode: 0o600 })
        contacts.set(contactKey, contact)
      }
      // Recover an interrupted event write on retry/restart without duplicating the contact.
      if (!recorded.has(contact.capture_id)) {
        await appendFile(events, JSON.stringify({
          event: 'email_capture', event_id: contact.capture_id, anon_id: contact.anon_id, session_id: contact.session_id,
          ts: contact.subscribed_at, received_at: new Date().toISOString(), path: '/',
          props: { placement: contact.placement, subscription: contact.subscription, capture_id: contact.capture_id },
        }) + '\n')
        recorded.add(contact.capture_id)
      }
      return { ok: true, already_subscribed: !created }
    })
    queue = operation.catch(() => {})
    return operation
  }
}
