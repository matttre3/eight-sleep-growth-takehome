import { afterEach, describe, expect, it } from 'vitest'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createEventStore, validateEvent } from './events.mjs'
const input = { event_id: '33333333-3333-4333-8333-333333333333', event: 'add_to_cart', anon_id: '11111111-1111-4111-8111-111111111111', session_id: '22222222-2222-4222-8222-222222222222', ts: '2026-08-15T10:00:00.000Z', path: '/', props: { sku: 'DRIFT-COVER-QUEEN', quantity: 1, value_cents: 1, email: 'private@example.test' }, email: 'private@example.test' }
const directories = []
afterEach(async () => { await Promise.all(directories.splice(0).map((dir) => rm(dir, { recursive: true, force: true }))) })
describe('conversion events', () => {
  it('whitelists properties and canonicalizes values against the catalog', () => {
    const result = validateEvent(input)
    expect(result.props.value_cents).toBe(217800)
    expect(JSON.stringify(result)).not.toContain('private')
    expect(validateEvent({ ...input, event: 'email_capture' })).toBeNull()
    expect(validateEvent({ ...input, props: { sku: 'invalid', quantity: 1 } })).toBeNull()
    expect(validateEvent({ ...input, event_id: '' })).toBeNull()
  })
  it('deduplicates concurrent sends, beacon retries and retries after restart', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'seven-events-')); directories.push(dir)
    const path = join(dir, 'events.jsonl')
    const store = createEventStore(path)
    const event = validateEvent(input)
    await Promise.all([store(event), store(event)])
    await createEventStore(path)(event)
    const lines = (await readFile(path, 'utf8')).trim().split('\n')
    expect(lines).toHaveLength(1)
  })
})
