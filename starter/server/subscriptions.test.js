import { afterEach, describe, expect, it } from 'vitest'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createSubscriptionStore, validateSubscription } from './subscriptions.mjs'

const directories = []
async function directory() { const dir = await mkdtemp(join(tmpdir(), 'seven-sleep-test-')); directories.push(dir); return dir }
const input = { email: 'Sleeper@example.test', anon_id: '11111111-1111-4111-8111-111111111111', session_id: '22222222-2222-4222-8222-222222222222', placement: 'after_pricing', consent: true }
const lines = async (path) => (await readFile(path, 'utf8')).trim().split('\n').map(JSON.parse)
afterEach(async () => { await Promise.all(directories.splice(0).map((dir) => rm(dir, { recursive: true, force: true }))) })

describe('email subscription', () => {
  it('validates required fields and discards unrelated personal fields', () => {
    expect(validateSubscription({ ...input, email: 'invalid' })).toBeNull()
    expect(validateSubscription({ ...input, consent: false })).toBeNull()
    expect(validateSubscription({ ...input, anon_id: '' })).toBeNull()
    expect(validateSubscription({ ...input, placement: 'unknown' })).toBeNull()
    expect(validateSubscription({ ...input, email: ' Sleeper@example.test ', name: 'Unneeded' })).toEqual({ email: 'sleeper@example.test', anon_id: input.anon_id, session_id: input.session_id, placement: input.placement, subscription: 'product_updates', schema_version: 1, attribution: { source: 'unknown', medium: 'unknown', channel: 'unknown' } })
  })
  it('persists the contact separately, emits a PII-free event and deduplicates concurrent submissions', async () => {
    const dir = await directory()
    const subscribe = createSubscriptionStore(dir)
    const results = await Promise.all([subscribe(validateSubscription(input)), subscribe(validateSubscription(input))])
    expect(results.map((result) => result.already_subscribed)).toEqual([false, true])
    const contacts = await lines(join(dir, 'subscribers.jsonl'))
    const events = await lines(join(dir, 'events.jsonl'))
    expect(contacts).toHaveLength(1)
    expect(events).toHaveLength(1)
    expect(contacts[0].email).toBe('sleeper@example.test')
    expect(events[0].anon_id).toBe(input.anon_id)
    expect(events[0].props.placement).toBe('after_pricing')
    expect(JSON.stringify(events)).not.toContain('example.test')
    expect(events[0].props.capture_id).toBe(contacts[0].capture_id)
    expect(await createSubscriptionStore(dir)(validateSubscription(input))).toEqual({ ok: true, already_subscribed: true })
    expect(await lines(join(dir, 'events.jsonl'))).toHaveLength(1)
  })
  it('recovers a missing event after a restart without duplicating the contact', async () => {
    const dir = await directory()
    await createSubscriptionStore(dir)(validateSubscription(input))
    await writeFile(join(dir, 'events.jsonl'), '')
    await createSubscriptionStore(dir)(validateSubscription(input))
    expect(await lines(join(dir, 'subscribers.jsonl'))).toHaveLength(1)
    expect(await lines(join(dir, 'events.jsonl'))).toHaveLength(1)
  })
  it('keeps product updates and monthly sleep tips as separate subscriptions', async () => {
    const dir = await directory()
    const subscribe = createSubscriptionStore(dir)
    await subscribe(validateSubscription(input))
    await subscribe(validateSubscription({ ...input, placement: 'footer' }))
    await subscribe(validateSubscription({ ...input, placement: 'footer' }))
    const events = await lines(join(dir, 'events.jsonl'))
    expect(events).toHaveLength(2)
    expect(events.map((event) => event.props.subscription)).toEqual(['product_updates', 'sleep_tips'])
    expect(await lines(join(dir, 'subscribers.jsonl'))).toHaveLength(2)
  })
  it('does not convert legacy sleep-tip consent into product-update consent', async () => {
    const dir = await directory()
    const original = validateSubscription({ ...input, placement: 'footer' })
    await createSubscriptionStore(dir)(original)
    const contacts = await lines(join(dir, 'subscribers.jsonl'))
    delete contacts[0].subscription
    contacts[0].placement = 'after_science'
    await writeFile(join(dir, 'subscribers.jsonl'), JSON.stringify(contacts[0]) + '\n')
    const result = await createSubscriptionStore(dir)(validateSubscription(input))
    expect(result.already_subscribed).toBe(false)
    expect(await lines(join(dir, 'subscribers.jsonl'))).toHaveLength(2)
  })

  it('deduplicates the two product forms and retains the first capture placement', async () => {
    const dir = await directory()
    const subscribe = createSubscriptionStore(dir)
    const first = validateSubscription({ ...input, placement: 'after_features' })
    expect(first.subscription).toBe('product_updates')
    expect((await subscribe(first)).already_subscribed).toBe(false)
    expect((await subscribe(validateSubscription(input))).already_subscribed).toBe(true)
    const events = await lines(join(dir, 'events.jsonl'))
    expect(events).toHaveLength(1)
    expect(events[0].props.placement).toBe('after_features')
    expect(await lines(join(dir, 'subscribers.jsonl'))).toHaveLength(1)
  })

  it('skips a corrupt log tail and safely appends a valid record', async () => {
    const dir = await directory()
    await writeFile(join(dir, 'events.jsonl'), '{broken tail')
    await writeFile(join(dir, 'subscribers.jsonl'), '{broken tail')
    const result = await createSubscriptionStore(dir)(validateSubscription(input))
    expect(result.ok).toBe(true)
    const events = (await readFile(join(dir, 'events.jsonl'), 'utf8')).trim().split('\n')
    expect(JSON.parse(events.at(-1)).event).toBe('email_capture')
    const health = await readFile(join(dir, 'analytics-diagnostics.jsonl'), 'utf8')
    expect(health).toContain('corrupt_log_rows')
    expect(health).not.toContain('sleeper@example.test')
  })
  it('can retry initialization after a temporary filesystem failure without restart', async () => {
    const dir = await directory()
    await rm(dir, { recursive: true })
    await writeFile(dir, 'temporarily unavailable')
    const subscribe = createSubscriptionStore(dir)
    await expect(subscribe(validateSubscription(input))).rejects.toThrow()
    await rm(dir)
    expect((await subscribe(validateSubscription(input))).ok).toBe(true)
  })

})
