import { describe, expect, it, vi } from 'vitest'
import { createVisitorIdentity } from './identity'

function storage() {
  const data = new Map<string, string>([['ss_email', 'old@example.test']])
  return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value) }, removeItem: (key: string) => { data.delete(key) } }
}
const first = '11111111-1111-4111-8111-111111111111'
const second = '22222222-2222-4222-8222-222222222222'

describe('visitor identity', () => {
  it('persists across reloads and does not derive identity from email', () => {
    const local = storage()
    expect(createVisitorIdentity(local, () => first)()).toBe(first)
    local.setItem('ss_email', 'another@example.test')
    const random = vi.fn(() => second)
    expect(createVisitorIdentity(local, random)()).toBe(first)
    expect(random).not.toHaveBeenCalled()
    expect(local.getItem('ss_email')).toBeNull()
  })
  it('does not merge independent visitors who have not provided an email', () => {
    expect(createVisitorIdentity(storage(), () => first)()).not.toBe(createVisitorIdentity(storage(), () => second)())
  })
  it('retains an in-memory identity when storage is blocked', () => {
    const blocked = { getItem() { throw Error('blocked') }, setItem() { throw Error('blocked') }, removeItem() { throw Error('blocked') } }
    const random = vi.fn(() => first)
    const identity = createVisitorIdentity(blocked, random)
    expect(identity()).toBe(first)
    expect(identity()).toBe(first)
    expect(random).toHaveBeenCalledTimes(1)
  })
})
