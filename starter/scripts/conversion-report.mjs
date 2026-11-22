import { isUuid } from '../shared/measurement.mjs'
import { readFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

export function conversionReport(rows, { now = new Date(), windowDays = 14 } = {}) {
  const visitors = new Map()
  const ids = new Set()
  for (const row of rows) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue
    if (!['page_view', 'email_capture', 'add_to_cart'].includes(row.event) || !isUuid(row.anon_id) || (!Number.isFinite(Date.parse(row.ts)) || Date.parse(row.ts) > +now)) continue
    const id = row.event_id ?? (row.event === 'email_capture' ? row.props?.capture_id : null)
    if (id && ids.has(id)) continue
    if (id) ids.add(id)
    const visitor = visitors.get(row.anon_id) ?? { emails: [], carts: [] }
    if (row.event === 'email_capture') visitor.emails.push(row)
    if (row.event === 'add_to_cart') visitor.carts.push(row)
    visitors.set(row.anon_id, visitor)
  }
  const all = [...visitors.values()]
  const email = all.filter((visitor) => visitor.emails.length)
  const cart = all.filter((visitor) => visitor.carts.length)
  const both = email.filter((visitor) => visitor.carts.length)
  const firstEmail = (visitor) => Math.min(...visitor.emails.map((row) => Date.parse(row.ts)))
  const firstCart = (visitor) => Math.min(...visitor.carts.map((row) => Date.parse(row.ts)))
  const windowMs = windowDays * 86400000
  const eligible = email.filter((visitor) => firstEmail(visitor) + windowMs <= +now)
  const converted = eligible.filter((visitor) => visitor.carts.some((row) => Date.parse(row.ts) >= firstEmail(visitor) && Date.parse(row.ts) <= firstEmail(visitor) + windowMs))
  const segment = (subscription) => {
    const group = email.filter((visitor) => visitor.emails.some((row) => row.props?.subscription === subscription))
    return { email_visitors: group.length, also_added_to_cart: group.filter((visitor) => visitor.carts.length).length }
  }
  return {
    scope: 'All valid events in the supplied file; unique browser visitors, not verified people.',
    observed_visitors: all.length, email_visitors: email.length, cart_visitors: cart.length,
    both_visitors: both.length, email_only: email.length - both.length, cart_only: cart.length - both.length,
    neither: all.length - email.length - cart.length + both.length,
    email_first: both.filter((visitor) => firstEmail(visitor) < firstCart(visitor)).length,
    cart_first: both.filter((visitor) => firstCart(visitor) < firstEmail(visitor)).length,
    simultaneous_first_events: both.filter((visitor) => firstCart(visitor) === firstEmail(visitor)).length,
    email_to_cart_window: { days: windowDays, mature_email_visitors: eligible.length, converted_visitors: converted.length, rate: eligible.length ? converted.length / eligible.length : null, awaiting_full_window: email.length - eligible.length },
    subscriptions: { product_updates: segment('product_updates'), sleep_tips: segment('sleep_tips') },
    placements: Object.fromEntries(['after_features', 'after_pricing', 'footer'].map((placement) => {
      const group = email.filter((visitor) => visitor.emails.some((row) => row.props?.placement === placement))
      return [placement, { email_visitors: group.length, also_added_to_cart: group.filter((visitor) => visitor.carts.length).length }]
    })),
    caveat: 'Observational association, not causal uplift. The 14-day window is a chosen starting hypothesis; recently captured visitors are excluded from the mature rate.',
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const path = process.argv[2] ?? fileURLToPath(new URL('../events.jsonl', import.meta.url))
  let text = ''
  try { text = await readFile(path, 'utf8') } catch (error) { if (error.code !== 'ENOENT') throw error }
  let malformedRows = 0
  const rows = text.split('\n').filter(Boolean).flatMap((line) => { try { return [JSON.parse(line)] } catch { malformedRows++; return [] } })
  console.log(JSON.stringify({ ...conversionReport(rows), malformed_rows: malformedRows }, null, 2))
}
