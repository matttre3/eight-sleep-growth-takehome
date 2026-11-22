import { describe, expect, it } from 'vitest'
import { getVariant, PRICING_EXPERIMENT, previewVariant } from './experiment'
import { sanitizeEvent } from '../../shared/measurement.mjs'

const id = 'abcdefab-cdef-4abc-8def-abcdefabcdef'
describe('visitor experiment assignment', () => {
  it('freezes known outputs so an accidental deterministic rebucketing is caught', () => {
    const vectors = [
      ['11111111-1111-4111-8111-111111111111', 'control', 'control'],
      ['44444444-1111-4111-8111-111111111111', 'variant', 'variant'],
      ['abcdefab-cdef-4abc-8def-abcdefabcdef', 'control', 'control'],
      ['deadbeef-1234-4abc-9def-0123456789ab', 'variant', 'control'],
    ]
    for (const [visitor, pricing, future] of vectors) {
      expect(getVariant(PRICING_EXPERIMENT, visitor)).toBe(pricing)
      expect(getVariant(PRICING_EXPERIMENT, visitor.toUpperCase())).toBe(pricing)
      expect(getVariant('future_test_v2', visitor)).toBe(future)
    }
  })
  it('is stable across calls, reload-equivalent imports, case and sessions', async () => {
    const expected = getVariant(PRICING_EXPERIMENT, id)
    const fresh = await import('../../shared/experiment.mjs')
    expect(fresh.getVariant(PRICING_EXPERIMENT, id)).toBe(expected)
    expect(getVariant(PRICING_EXPERIMENT, id.toUpperCase())).toBe(expected)
    expect(Array.from({ length: 100 }, () => getVariant(PRICING_EXPERIMENT, id)).every(value => value === expected)).toBe(true)
  })
  it('is approximately balanced on 10000 independent UUIDs and salts by experiment', async () => {
    const ids = await Promise.all(Array.from({ length: 10000 }, async (_, index) => {
      const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`fixture:${index}`)))
      const hex = [...bytes].map(byte => byte.toString(16).padStart(2,'0')).join('')
      return `${hex.slice(0,8)}-${hex.slice(8,12)}-4${hex.slice(13,16)}-8${hex.slice(17,20)}-${hex.slice(20,32)}`
    }))
    const count = ids.filter(id => getVariant(PRICING_EXPERIMENT, id) === 'variant').length
    expect(count).toBeGreaterThan(4700); expect(count).toBeLessThan(5300)
    const changed = ids.filter(id => getVariant(PRICING_EXPERIMENT, id) !== getVariant('future_test_v2', id)).length
    expect(changed).toBeGreaterThan(4500); expect(changed).toBeLessThan(5500)
  })
  it('rejects missing identity instead of silently rebucketing', () => {
    expect(() => getVariant(PRICING_EXPERIMENT, '')).toThrow()
  })
  it('limits visual previews to development and known variants', () => {
    expect(previewVariant('?preview_pricing=variant', true)).toBe('variant')
    expect(previewVariant('?preview_pricing=control', true)).toBe('control')
    expect(previewVariant('?preview_pricing=variant', false)).toBeNull()
    expect(previewVariant('?preview_pricing=other', true)).toBeNull()
  })
  it('validates experiment keys and assignment and strips unneeded fields', () => {
    const event = { schema_version: 2, event: 'experiment_exposure', event_id: id, anon_id: id, session_id: id, ts: '2026-08-15T10:00:00Z', path: '/', props: { experiment: PRICING_EXPERIMENT, variant: getVariant(PRICING_EXPERIMENT, id), email: 'private@example.test' } }
    expect(sanitizeEvent(event).event?.props).toEqual({ experiment: PRICING_EXPERIMENT, variant: getVariant(PRICING_EXPERIMENT, id) })
    expect(sanitizeEvent({ ...event, props: { ...event.props, experiment: 'unknown' } }).error).toBe('invalid_experiment')
    expect(sanitizeEvent({ ...event, props: { ...event.props, variant: event.props.variant === 'control' ? 'variant' : 'control' } }).error).toBe('invalid_experiment')
  })
})
