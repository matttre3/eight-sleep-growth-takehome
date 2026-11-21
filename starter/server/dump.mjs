// npm run events — quick look at what has been collected.
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const store = join(dirname(dirname(fileURLToPath(import.meta.url))), 'events.jsonl')
const raw = await readFile(store, 'utf8').catch(() => '')
const rows = raw.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l))

console.log(`${rows.length} events\n`)
const byEvent = {}
const anon = new Set()
const sessions = new Set()
for (const r of rows) {
  byEvent[r.event] = (byEvent[r.event] ?? 0) + 1
  anon.add(r.anon_id)
  sessions.add(r.session_id)
}
for (const [k, v] of Object.entries(byEvent).sort((a, b) => b[1] - a[1])) {
  console.log(`  ${String(v).padStart(6)}  ${k}`)
}
console.log(`\n${anon.size} distinct anon_id, ${sessions.size} distinct session_id`)
