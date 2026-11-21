import { appendFile, readFile, mkdir } from 'node:fs/promises'
import { dirname } from 'node:path'
import { createRequire } from 'node:module'
const products = createRequire(import.meta.url)('../../products.json')
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function validateEvent(input) {
  if (!input || !uuid.test(input.event_id ?? '') || !uuid.test(input.anon_id ?? '') || !uuid.test(input.session_id ?? '')) return null
  if (typeof input.ts !== 'string' || !Number.isFinite(Date.parse(input.ts)) || input.path !== '/') return null
  let props = {}
  if (input.event === 'add_to_cart') {
    const product = products.prices.find((item) => item.sku === input.props?.sku)
    if (!product || input.props?.quantity !== 1) return null
    props = { sku: product.sku, quantity: 1, currency: products.currency, product_price_cents: product.price, membership_price_cents: products.membership.price, value_cents: product.price + products.membership.price }
  } else if (input.event !== 'page_view') return null
  // Whitelist fields: don't collect email, profile selections, query strings or arbitrary properties.
  const attribution = Object.fromEntries(['utm_source', 'utm_medium'].flatMap((key) => typeof input[key] === 'string' && /^[a-z0-9._ -]{1,100}$/i.test(input[key]) ? [[key, input[key]]] : []))
  return { ...attribution, event_id: input.event_id, event: input.event, anon_id: input.anon_id, session_id: input.session_id, ts: input.ts, path: '/', props }
}

export function createEventStore(path) {
  const ids = new Set()
  let ready
  let queue = Promise.resolve()
  async function initialize() {
    await mkdir(dirname(path), { recursive: true })
    try {
      for (const line of (await readFile(path, 'utf8')).split('\n').filter(Boolean)) {
        try { const row = JSON.parse(line); if (row.event_id) ids.add(row.event_id) } catch { /* Ignore preexisting malformed rows when indexing IDs. */ }
      }
    } catch (error) { if (error.code !== 'ENOENT') throw error }
  }
  return (event) => {
    const operation = queue.then(async () => {
      await (ready ??= initialize())
      if (ids.has(event.event_id)) return
      await appendFile(path, JSON.stringify({ ...event, received_at: new Date().toISOString() }) + '\n')
      ids.add(event.event_id)
    })
    queue = operation.catch(() => {})
    return operation
  }
}
