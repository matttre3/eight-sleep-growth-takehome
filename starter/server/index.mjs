// Event collector. Appends one JSON object per line to events.jsonl.
// Validates and deduplicates the point 2 conversion events.

import { diagnostic } from './jsonl.mjs'
import { sanitizeEvent } from '../shared/measurement.mjs'
import { createServer } from 'node:http'
import { createSubscriptionStore, validateSubscription } from './subscriptions.mjs'
import { createEventStore, validateEvent } from './events.mjs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const store = join(root, 'events.jsonl')
const PORT = Number(process.env.PORT ?? 8787)
const subscribe = createSubscriptionStore(root)
const collect = createEventStore(store)

const server = createServer(async (req, res) => {
  res.setHeader('access-control-allow-origin', '*')
  res.setHeader('access-control-allow-headers', 'content-type')
  if (req.method === 'OPTIONS') return res.writeHead(204).end()

  if (req.method === 'POST' && req.url === '/api/subscribe') {
    res.setHeader('content-type', 'application/json')
    res.setHeader('cache-control', 'no-store')
    if (!req.headers['content-type']?.startsWith('application/json')) {
      return res.writeHead(415).end(JSON.stringify({ ok: false }))
    }
    try {
      let body = ''
      for await (const chunk of req) {
        body += chunk
        if (Buffer.byteLength(body) > 4096) return res.writeHead(413).end(JSON.stringify({ ok: false }))
      }
      let input
      try { input = validateSubscription(JSON.parse(body)) }
      catch { return res.writeHead(400).end(JSON.stringify({ ok: false })) }
      if (!input) return res.writeHead(400).end(JSON.stringify({ ok: false }))
      const result = await subscribe(input)
      return res.writeHead(200).end(JSON.stringify(result))
    } catch {
      await diagnostic(root, 'subscription_storage_failure')
      return res.writeHead(503).end(JSON.stringify({ ok: false }))
    }
  }

  if (req.method === 'POST' && req.url === '/api/collect') {
    res.setHeader('content-type', 'application/json')
    if (!req.headers['content-type']?.startsWith('application/json')) return res.writeHead(415).end('{"ok":false}')
    try {
      let body = ''
      for await (const chunk of req) {
        body += chunk
        if (Buffer.byteLength(body) > 4096) return res.writeHead(413).end('{"ok":false}')
      }
      let event
      try { event = validateEvent(JSON.parse(body)) } catch { await diagnostic(root, 'invalid_json'); return res.writeHead(400).end('{"ok":false}') }
      if (!event) {
        let reason = 'invalid_event'
        try { reason = sanitizeEvent(JSON.parse(body)).error ?? reason } catch { reason = 'invalid_json' }
        await diagnostic(root, reason)
        return res.writeHead(400).end(JSON.stringify({ ok: false, reason }))
      }
      await collect(event)
      return res.writeHead(200).end('{"ok":true}')
    } catch { await diagnostic(root, 'event_storage_failure'); return res.writeHead(503).end('{"ok":false}') }
  }

  res.writeHead(404).end()
})

server.listen(PORT, () => console.log(`collector on http://localhost:${PORT}`))
