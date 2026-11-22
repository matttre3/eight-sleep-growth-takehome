import { readFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { resolve, dirname, join } from 'node:path'
import { ENGAGEMENT_MS, MEANINGFUL_EVENTS, SESSION_TIMEOUT, sanitizeEvent } from '../shared/measurement.mjs'

export function weeklyReport(input, { from, to, now = new Date() }) {
  const start = +new Date(from), end = +new Date(to), asOf = +new Date(now)
  if (![start, end, asOf].every(Number.isFinite) || start >= end || end > asOf) throw Error('Use a valid [from,to) period ending no later than now.')
  const quality = { duplicate_events: 0, invalid_events: 0, legacy_events: 0, future_events: 0, orphan_sessions: 0, captures_without_form_view: 0 }
  const seen = new Set(), sessions = new Map(), events = []
  for (const raw of input) {
    if (raw && typeof raw === 'object' && !Array.isArray(raw) && raw.schema_version !== 2 && typeof raw.event === 'string' && typeof raw.anon_id === 'string') { quality.legacy_events++; continue }
    const checked = sanitizeEvent(raw, { now: asOf, allowCapture: true })
    if (!checked.event) { quality.invalid_events++; continue }
    const row = checked.event
    if (Date.parse(row.ts) > asOf) { quality.future_events++; continue }
    if (row.schema_version !== 2) { quality.legacy_events++; continue }
    if (seen.has(row.event_id)) { quality.duplicate_events++; continue }
    seen.add(row.event_id); events.push(row)
    const session = sessions.get(row.session_id) ?? { id: row.session_id, events: [], pages: new Map(), last: 0 }
    session.events.push(row); session.last = Math.max(session.last, Date.parse(row.ts))
    if (row.event === 'session_start') session.start = row
    if (row.event === 'session_progress') {
      const old = session.pages.get(row.props.page_id) ?? { active: 0, scroll: 0 }
      session.pages.set(row.props.page_id, { active: Math.max(old.active, row.props.active_ms), scroll: Math.max(old.scroll, row.props.scroll_percent) })
    }
    sessions.set(row.session_id, session)
  }
  const selected = []
  for (const session of sessions.values()) {
    if (!session.start) { quality.orphan_sessions++; continue }
    const entry = Date.parse(session.start.ts)
    if (entry < start || entry >= end) continue
    session.closed = session.last + SESSION_TIMEOUT <= asOf
    session.active = [...session.pages.values()].reduce((sum, page) => sum + page.active, 0)
    session.engaged = session.active >= ENGAGEMENT_MS || session.events.some(row => row.event === 'engagement' || MEANINGFUL_EVENTS.includes(row.event))
    session.scroll = Math.max(0, ...[...session.pages.values()].map(page => page.scroll), ...session.events.filter(row => row.event === 'scroll_depth').map(row => row.props.percent))
    selected.push(session)
  }
  const rate = (numerator, denominator) => ({ numerator, denominator, rate: denominator ? numerator / denominator : null })
  const has = (session, name) => session.events.some(row => row.event === name)
  const summarize = group => {
    const closed = group.filter(session => session.closed)
    return { sessions: group.length, bounce: { ...rate(closed.filter(session => !session.engaged).length, closed.length), pending_sessions: group.length - closed.length }, email_capture: rate(group.filter(session => has(session, 'email_capture')).length, group.length), add_to_cart: rate(group.filter(session => has(session, 'add_to_cart')).length, group.length) }
  }
  const captures = new Map(), carts = new Map()
  for (const row of events) {
    const time = Date.parse(row.ts)
    if (row.event === 'email_capture') captures.set(row.anon_id, Math.min(captures.get(row.anon_id) ?? Infinity, time))
    if (row.event === 'add_to_cart') carts.set(row.anon_id, [...carts.get(row.anon_id) ?? [], time])
  }
  const windowMs = 14 * 86400000, cohortStart = start - windowMs, cohortEnd = end - windowMs
  const leads = [...captures].filter(([, time]) => time >= cohortStart && time < cohortEnd)
  const mature = leads.filter(([, time]) => time + windowMs <= asOf)
  const converted = mature.filter(([id, time]) => (carts.get(id) ?? []).some(cart => cart >= time && cart <= time + windowMs))
  const forms = Object.fromEntries(['after_features', 'after_pricing'].map(placement => {
    const exposed = selected.filter(session => session.events.some(row => row.event === 'email_form_view' && row.props.placement === placement))
    const captured = selected.filter(session => session.events.some(row => row.event === 'email_capture' && row.props.placement === placement))
    const exposedIds = new Set(exposed.map(session => session.id))
    quality.captures_without_form_view += captured.filter(session => !exposedIds.has(session.id)).length
    return [placement, { exposure_sessions: exposed.length, capture_sessions: captured.length, capture_per_exposed_session: rate(captured.filter(session => exposedIds.has(session.id)).length, exposed.length) }]
  }))
  return {
    definition_version: 2, period: { from: new Date(start).toISOString(), to_exclusive: new Date(end).toISOString(), as_of: new Date(asOf).toISOString(), timezone: 'UTC', basis: 'Sessions starting in [from,to); not unique people or raw page views.' },
    five_numbers: { ...summarize(selected), email_to_cart_14_days: { cohort_from: new Date(cohortStart).toISOString(), cohort_to_exclusive: new Date(cohortEnd).toISOString(), ...rate(converted.length, mature.length), awaiting_full_window: leads.length - mature.length } },
    channels: Object.fromEntries([...new Set(selected.map(session => session.start.attribution.channel))].sort().map(channel => [channel, summarize(selected.filter(session => session.start.attribution.channel === channel))])),
    forms,
    funnel: Object.fromEntries(['page_view', 'cta_click', 'feature_change', 'profile_interaction', 'pricing_view', 'configuration_change', 'email_submit', 'email_capture', 'add_to_cart'].map(event => [event, selected.filter(session => has(session, event)).length])),
    scroll_reach: Object.fromEntries([25, 50, 75, 90, 100].map(percent => [percent, rate(selected.filter(session => session.scroll >= percent).length, selected.length)])),
    quality: { ...quality, scope: 'Input-file validation counts; server_diagnostics, when supplied by the CLI, are filtered to the selected period.' },
    caveats: ['Bounce is defined as no 10 seconds of focused visible activity and no meaningful interaction/conversion; only expired sessions enter its denominator.', 'Lead-to-cart uses the week shifted back 14 days, allowing a complete follow-up window; this is an operational choice, not inferred purchase lag.', 'Exposure and conversion rates are observational; position and audience differ. Scroll reach does not prove reading.', 'Late offline events can revise past reports. Version 1 events and sessions without a start event are excluded rather than silently mixed.'],
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2), flag = name => { const i = args.indexOf(name); if (i < 0) return undefined; if (!args[i + 1] || args[i + 1].startsWith('--')) throw Error(`Missing value for ${name}`); return args[i + 1] }
  const now = new Date(flag('--now') ?? Date.now()), today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  const from = flag('--from') ?? new Date(today - 7 * 86400000).toISOString(), to = flag('--to') ?? new Date(today).toISOString()
  const path = flag('--input') ?? fileURLToPath(new URL('../events.jsonl', import.meta.url))
  let text = ''; try { text = await readFile(path, 'utf8') } catch (error) { if (error.code !== 'ENOENT') throw error }
  let malformed = 0
  const rows = text.split('\n').filter(Boolean).flatMap(line => { try { return [JSON.parse(line)] } catch { malformed++; return [] } })
  const report = weeklyReport(rows, { from, to, now })
  report.quality.malformed_rows = malformed
  let diagnostics = ''; try { diagnostics = await readFile(join(dirname(path), 'analytics-diagnostics.jsonl'), 'utf8') } catch (error) { if (error.code !== 'ENOENT') throw error }
  report.quality.server_diagnostics = {}
  for (const line of diagnostics.split('\n').filter(Boolean)) {
    try { const row = JSON.parse(line); if (Date.parse(row.ts) >= +new Date(from) && Date.parse(row.ts) < +new Date(to)) report.quality.server_diagnostics[row.reason] = (report.quality.server_diagnostics[row.reason] ?? 0) + (row.count ?? 1) } catch { /* Diagnostics are best-effort, not conversions. */ }
  }
  console.log(JSON.stringify(report, null, 2))
}
