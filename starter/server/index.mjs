// Event collector. Appends one JSON object per line to events.jsonl.
// Deliberately minimal. It validates almost nothing.

import { createServer } from 'node:http'
import { appendFile, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const store = join(root, 'events.jsonl')
const PORT = 8787

const server = createServer(async (req, res) => {
  res.setHeader('access-control-allow-origin', '*')
  res.setHeader('access-control-allow-headers', 'content-type')
  if (req.method === 'OPTIONS') return res.writeHead(204).end()

  if (req.method === 'POST' && req.url === '/api/collect') {
    let body = ''
    for await (const chunk of req) body += chunk
    try {
      const parsed = JSON.parse(body)
      await mkdir(dirname(store), { recursive: true })
      await appendFile(store, JSON.stringify({ ...parsed, received_at: new Date().toISOString() }) + '\n')
      res.writeHead(200, { 'content-type': 'application/json' }).end('{"ok":true}')
    } catch {
      res.writeHead(200, { 'content-type': 'application/json' }).end('{"ok":true}')
    }
    return
  }

  res.writeHead(404).end()
})

server.listen(PORT, () => console.log(`collector on http://localhost:${PORT}`))
