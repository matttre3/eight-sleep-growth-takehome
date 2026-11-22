import { appendFile, mkdir } from 'node:fs/promises'
import { dirname } from 'node:path'
import { createRequire } from 'node:module'
import { isUuid, sanitizeEvent } from '../shared/measurement.mjs'
import { readJsonLines, ensureJsonlBoundary } from './jsonl.mjs'
const products = createRequire(import.meta.url)('../../products.json')
export function validateEvent(input, options) {
  const { event } = sanitizeEvent(input, options)
  if (!event) return null
  if (event.event === 'add_to_cart') {
    const product = products.prices.find(item => item.sku === event.props.sku)
    if (!product) return null
    Object.assign(event.props, { currency: products.currency, product_price_cents: product.price, membership_price_cents: products.membership.price, value_cents: product.price + products.membership.price })
  }
  return event
}
export function createEventStore(path) {
  const ids = new Set(); let ready, queue = Promise.resolve()
  async function initialize() {
    await mkdir(dirname(path), { recursive: true }); await ensureJsonlBoundary(path); ids.clear()
    for (const row of await readJsonLines(path)) if (isUuid(row.event_id)) ids.add(row.event_id)
  }
  const ensureReady = () => ready ??= initialize().catch(error => { ready = undefined; throw error })
  return event => {
    const operation = queue.then(async () => {
      await ensureReady()
      if (ids.has(event.event_id)) return
      await appendFile(path, JSON.stringify({ ...event, received_at: new Date().toISOString() }) + '\n')
      ids.add(event.event_id)
    })
    queue = operation.catch(() => {})
    return operation
  }
}
