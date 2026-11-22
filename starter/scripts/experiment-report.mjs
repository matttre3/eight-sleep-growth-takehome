import { readFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { sanitizeEvent } from '../shared/measurement.mjs'
import { CONVERSION_WINDOW_DAYS, PRICING_EXPERIMENT } from '../shared/experiment.mjs'

const day = 86400000
export function samplePerArm(p0, relativeLift) {
  if (!(p0 > 0 && p0 < 1 && relativeLift > 0 && p0 * (1 + relativeLift) < 1)) throw Error('Invalid sizing inputs')
  const p1 = p0 * (1 + relativeLift), mean = (p0 + p1) / 2
  return Math.ceil((1.959963984540054 * Math.sqrt(2 * mean * (1 - mean)) + .8416212335729143 * Math.sqrt(p0 * (1 - p0) + p1 * (1 - p1))) ** 2 / (p1 - p0) ** 2)
}
export function guardrailSamplePerArm(p0, margin) {
  if (!(p0 > 0 && p0 < 1 && margin > 0 && margin < p0)) throw Error('Invalid guardrail sizing inputs')
  return Math.ceil(2*p0*(1-p0)*(1.959963984540054+.8416212335729143)**2/margin**2)
}
function rate(successes, total) {
  if (!total) return { successes, total, rate: null, interval_95: null }
  const p = successes / total, z = 1.959963984540054, d = 1 + z * z / total
  const center = (p + z * z / (2 * total)) / d
  const half = z * Math.sqrt(p * (1-p) / total + z * z / (4 * total * total)) / d
  return { successes, total, rate: p, interval_95: [Math.max(0, center-half), Math.min(1, center+half)] }
}
function difference(control, variant) {
  if (control.rate === null || variant.rate === null) return null
  const delta = variant.rate - control.rate
  return { absolute: delta, relative: control.rate ? delta / control.rate : null, interval_95: [
    Math.max(-1, delta-Math.hypot(variant.rate-variant.interval_95[0], control.interval_95[1]-control.rate)),
    Math.min(1, delta+Math.hypot(variant.interval_95[1]-variant.rate, control.rate-control.interval_95[0])),
  ] }
}
function srm(control, variant) {
  const n = control + variant
  if (!n) return { control, variant, p_value: null, alert: false }
  const x = Math.abs(control-variant)/Math.sqrt(2*n), t = 1/(1+.3275911*x)
  const p = (((((1.061405429*t-1.453152027)*t)+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-x*x)
  return { control, variant, p_value: Math.min(1,Math.max(0,p)), alert: p < .001 }
}

/** Intention-to-treat: enrollment is before the purchase-area UI differs. */
export function experimentReport(input, { now = new Date(), from = '1970-01-01T00:00:00Z', to = now } = {}) {
  const asOf = +new Date(now), start = +new Date(from), end = +new Date(to)
  if (![asOf,start,end].every(Number.isFinite) || start >= end || end > asOf) throw Error('Invalid enrollment period')
  const quality = { invalid: 0, legacy: 0, future: 0, duplicates: 0, exposure_without_enrollment: 0 }
  const events = [], seen = new Set(), visitors = new Map()
  for (const raw of input) {
    if (raw && typeof raw === 'object' && !Array.isArray(raw) && raw.schema_version !== 2 && typeof raw.event === 'string') { quality.legacy++; continue }
    const checked = sanitizeEvent(raw, { now: asOf, allowCapture: true })
    if (!checked.event || checked.event.schema_version !== 2) { quality.invalid++; continue }
    const event = checked.event
    if (+new Date(event.ts) > asOf) { quality.future++; continue }
    if (seen.has(event.event_id)) { quality.duplicates++; continue }
    seen.add(event.event_id); events.push(event)
  }
  for (const event of events) {
    if (event.event !== 'experiment_eligible') continue
    const old = visitors.get(event.anon_id)
    if (!old || +new Date(event.ts) < old.time) visitors.set(event.anon_id, { id: event.anon_id, variant: event.props.variant, time: +new Date(event.ts) })
  }
  for (const event of events) if (event.event === 'experiment_exposure' && !visitors.has(event.anon_id)) quality.exposure_without_enrollment++
  const enrolled = [...visitors.values()].filter(visitor => visitor.time >= start && visitor.time < end)
  const windowMs = CONVERSION_WINDOW_DAYS * day
  const mature = enrolled.filter(visitor => visitor.time + windowMs <= asOf)
  const byVisitor = new Map()
  for (const event of events) { const group = byVisitor.get(event.anon_id) ?? []; group.push(event); byVisitor.set(event.anon_id, group) }
  const groups = Object.fromEntries(['control','variant'].map(variant => {
    const all = enrolled.filter(visitor => visitor.variant === variant), ready = mature.filter(visitor => visitor.variant === variant)
    const has = (visitor, name) => (byVisitor.get(visitor.id) ?? []).some(event => event.event === name && +new Date(event.ts) >= visitor.time && +new Date(event.ts) <= visitor.time+windowMs)
    return [variant, { enrolled: all.length, mature: ready.length, pending: all.length-ready.length,
      add_to_cart: rate(ready.filter(visitor => has(visitor,'add_to_cart')).length,ready.length),
      email_capture: rate(ready.filter(visitor => (byVisitor.get(visitor.id) ?? []).some(event => event.event === 'email_capture' && event.props.subscription === 'product_updates' && +new Date(event.ts) >= visitor.time && +new Date(event.ts) <= visitor.time+windowMs)).length,ready.length),
      qualified_exposure: all.filter(visitor => has(visitor,'experiment_exposure')).length,
      pricing_reached: all.filter(visitor => has(visitor,'pricing_view')).length,
    }]
  }))
  return { experiment: PRICING_EXPERIMENT, as_of: new Date(asOf).toISOString(), enrollment: { from: new Date(start).toISOString(), to_exclusive: new Date(end).toISOString() }, window_days: CONVERSION_WINDOW_DAYS,
    basis: 'Unique persistently identified browser visitors enrolled on page mount; mature seven-day follow-up. Exposure is diagnostic, never a denominator filter.',
    groups, add_to_cart_difference: difference(groups.control.add_to_cart,groups.variant.add_to_cart), email_capture_difference: difference(groups.control.email_capture,groups.variant.email_capture),
    srm_enrollment: srm(groups.control.enrolled,groups.variant.enrolled), srm_mature: srm(groups.control.mature,groups.variant.mature), quality,
    illustrative_sizing: { alpha_two_sided: .05, power: .8, hypothetical_visitor_baseline: .0103, baseline_source: 'Exercise session rates used only as visitor-rate proxies; validate before launch.', relative_mde: .20, per_arm: samplePerArm(.0103,.20), total: 2*samplePerArm(.0103,.20), email_guardrail: { hypothetical_baseline: .076, proposed_absolute_margin: .005, per_arm: guardrailSamplePerArm(.076,.005), assumption: 'Normal approximation at zero true loss; proposed business tolerance, not supplied by Eight Sleep.' }, rounded_combined_target: 90000 },
    interpretation: ['No automatic ship decision. Pointwise Wilson rate intervals and Newcombe independent-proportion difference intervals; no sequential peeking correction.', 'SRM uses a chi-square(1) normal-tail approximation, alert p<.001. Investigate assignment/telemetry before effect interpretation.', 'Exposure differs by surface: control CTA versus variant reassurance. Do not compare exposure-filtered conversion rates as a causal result.', 'Newer cohorts remain pending. Delayed events can revise results. Email capture and cart value are not purchase revenue.'],
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2)
  const flag = name => { const index = args.indexOf(name); if (index < 0) return undefined; if (!args[index+1] || args[index+1].startsWith('--')) throw Error(`Missing value for ${name}`); return args[index+1] }
  const path = flag('--input') ?? fileURLToPath(new URL('../events.jsonl',import.meta.url))
  let text = ''; try { text = await readFile(path,'utf8') } catch (error) { if (error.code !== 'ENOENT') throw error }
  let malformed = 0
  const rows = text.split('\n').filter(Boolean).flatMap(line => { try { return [JSON.parse(line)] } catch { malformed++; return [] } })
  const report = experimentReport(rows,{ now: flag('--now') ?? new Date(), ...(flag('--from') ? {from:flag('--from')} : {}), ...(flag('--to') ? {to:flag('--to')} : {}) })
  report.quality.malformed = malformed
  console.log(JSON.stringify(report,null,2))
}
