import { weeklyReport } from './weekly-report.mjs'
const id = n => `${String(n).padStart(8, '0')}-1111-4111-8111-111111111111`
let sequence = 1000
const row = (event, session, ts, props = {}, visitor = session, channel = 'paid_social') => ({ schema_version: 2, event_id: id(sequence++), event, anon_id: id(visitor + 100), session_id: id(session), ts, path: '/', attribution: { source: channel === 'email' ? 'newsletter' : 'meta', medium: channel, channel }, props })
const events = [
  row('session_start', 1, '2026-08-10T10:00:00Z'), row('page_view', 1, '2026-08-10T10:00:01Z', { page_id: id(501) }),
  row('email_form_view', 1, '2026-08-10T10:00:03Z', { placement: 'after_features' }),
  row('email_capture', 1, '2026-08-10T10:00:05Z', { placement: 'after_features', capture_id: id(601), subscription: 'product_updates' }),
  row('add_to_cart', 1, '2026-08-10T10:00:08Z', { sku: 'DRIFT-COVER-QUEEN', quantity: 1 }),
  row('session_start', 2, '2026-08-11T10:00:00Z'), row('session_progress', 2, '2026-08-11T10:00:03Z', { page_id: id(502), sequence: 1, active_ms: 3000, scroll_percent: 25 }),
  row('session_start', 3, '2026-08-12T10:00:00Z', {}, 3, 'email'), row('session_progress', 3, '2026-08-12T10:00:12Z', { page_id: id(503), sequence: 1, active_ms: 12000, scroll_percent: 75 }, 3, 'email'),
  row('email_form_view', 3, '2026-08-12T10:00:13Z', { placement: 'after_pricing' }, 3, 'email'),
  row('session_start', 4, '2026-07-28T10:00:00Z'), row('email_capture', 4, '2026-07-28T10:00:05Z', { placement: 'after_features', capture_id: id(604), subscription: 'product_updates' }),
  row('session_start', 5, '2026-07-29T10:00:00Z'), row('email_capture', 5, '2026-07-29T10:00:05Z', { placement: 'after_pricing', capture_id: id(605), subscription: 'product_updates' }),
  row('session_start', 6, '2026-08-01T10:00:00Z', {}, 4), row('add_to_cart', 6, '2026-08-01T10:00:02Z', { sku: 'DRIFT-PRO-KING', quantity: 1 }, 4),
]
const report = weeklyReport(events, { from: '2026-08-10', to: '2026-08-17', now: '2026-08-18' })
if (report.five_numbers.sessions !== 3 || report.five_numbers.bounce.numerator !== 1 || report.five_numbers.email_to_cart_14_days.rate !== .5) throw Error('Demo does not match the expected fixture.')
console.log(JSON.stringify({ synthetic: true, description: 'Demonstration fixture, not observed business results.', report }, null, 2))
