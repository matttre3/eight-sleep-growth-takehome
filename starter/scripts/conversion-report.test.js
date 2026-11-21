import { expect, it } from 'vitest'
import { conversionReport } from './conversion-report.mjs'
const row = (event, anon_id, day, event_id) => ({ event, anon_id: `${{a:'11111111',b:'22222222',c:'33333333',d:'44444444'}[anon_id]}-1111-4111-8111-111111111111`, ts: `2026-08-${String(day).padStart(2, '0')}T00:00:00Z`, event_id, props: { subscription: 'product_updates' } })
it('joins both orders, deduplicates retries and excludes immature cohorts from the 14-day rate', () => {
  const rows = [row('email_capture', 'a', 1, 'e1'), row('add_to_cart', 'a', 5, 'a1'), row('add_to_cart', 'a', 5, 'a1'), row('add_to_cart', 'b', 1, 'a2'), row('email_capture', 'b', 2, 'e2'), row('email_capture', 'c', 20, 'e3'), row('page_view', 'd', 1, 'p1')]
  const report = conversionReport(rows, { now: new Date('2026-08-22T00:00:00Z') })
  expect(report.observed_visitors).toBe(4)
  expect(report.both_visitors).toBe(2)
  expect(report.email_first).toBe(1)
  expect(report.cart_first).toBe(1)
  expect(report.neither).toBe(1)
  expect(report.email_to_cart_window).toMatchObject({ mature_email_visitors: 2, converted_visitors: 1, rate: .5, awaiting_full_window: 1 })
})
it('reports an undefined rate for an empty or entirely immature cohort', () => {
  expect(conversionReport([]).email_to_cart_window.rate).toBeNull()
})
