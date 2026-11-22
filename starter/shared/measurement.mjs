import { getVariant, PRICING_EXPERIMENT } from './experiment.mjs'
export const SESSION_TIMEOUT = 30 * 60 * 1000
export const ENGAGEMENT_MS = 10000
export const QUEUE_TTL = 7 * 86400000
export const SCROLL_STEPS = [25, 50, 75, 90, 100]
export const PLACEMENTS = ['after_features', 'after_pricing']
export const EVENT_NAMES = ['session_start', 'page_view', 'engagement', 'session_progress', 'scroll_depth', 'email_form_view', 'pricing_view', 'cta_click', 'feature_change', 'profile_interaction', 'configuration_change', 'email_submit', 'email_error', 'add_to_cart', 'email_capture', 'experiment_eligible', 'experiment_exposure']
export const MEANINGFUL_EVENTS = ['cta_click', 'feature_change', 'profile_interaction', 'configuration_change', 'email_submit', 'add_to_cart', 'email_capture']
export const CHANNELS = ['direct', 'paid_social', 'organic_social', 'paid_search', 'organic_search', 'branded_search', 'non_brand_search', 'email', 'affiliate', 'podcast', 'referral', 'other', 'unknown']
export const isUuid = value => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
export const unknownAttribution = () => ({ source: 'unknown', medium: 'unknown', channel: 'unknown' })

export function safeToken(value) {
  if (typeof value !== 'string') return undefined
  const text = value.normalize('NFKC').trim()
  if (!text || text.length > 100 || /[@\p{Cc}\p{Cf}]/u.test(text) || /https?:\/\//i.test(text)) return undefined
  return /^[\p{L}\p{N} ._~+/:\-]+$/u.test(text) ? text : undefined
}
function channelFor(source, medium) {
  if (['branded_search', 'brand_search'].includes(source) || medium === 'branded_search') return 'branded_search'
  if (['non_brand_search', 'nonbrand_search'].includes(source) || medium === 'non_brand_search') return 'non_brand_search'
  if (['email', 'affiliate', 'podcast'].includes(medium)) return medium
  if (['paid_social', 'paidsocial'].includes(medium)) return 'paid_social'
  const social = /facebook|instagram|meta|tiktok|linkedin|pinterest|twitter|^x$/.test(source)
  if (['cpc', 'ppc', 'paid_search', 'paidsearch', 'sem'].includes(medium)) return social ? 'paid_social' : /google|bing|yahoo|duckduckgo/.test(source) ? 'paid_search' : 'other'
  if (['social', 'organic_social'].includes(medium)) return 'organic_social'
  if (medium === 'organic') return social ? 'organic_social' : 'organic_search'
  if (medium === 'referral') return 'referral'
  return 'other'
}
export function parseAttribution(search, referrer = '', origin = '') {
  const params = new Map([...new URLSearchParams(search)].map(([key, value]) => [key.toLowerCase(), value]))
  const values = Object.fromEntries(['source', 'medium', 'campaign', 'content', 'term'].flatMap(key => {
    const value = safeToken(params.get(`utm_${key}`))
    return value ? [[key, ['source', 'medium'].includes(key) ? value.toLowerCase() : value]] : []
  }))
  if (values.source || values.medium) {
    const source = values.source ?? 'unknown', medium = values.medium ?? 'unknown'
    return { ...values, source, medium, channel: channelFor(source, medium) }
  }
  try {
    const url = new URL(referrer)
    if (url.origin !== origin && ['http:', 'https:'].includes(url.protocol)) {
      const domain = url.hostname.replace(/^www\./, '').toLowerCase()
      const searchEngine = /(^|\.)(google\.[a-z.]+|bing.com|duckduckgo.com|search.yahoo.com)$/.test(domain)
      const social = /(^|\.)(facebook.com|instagram.com|t.co|linkedin.com|pinterest.com|tiktok.com)$/.test(domain)
      return { ...values, source: domain, medium: searchEngine ? 'organic' : social ? 'social' : 'referral', channel: searchEngine ? 'organic_search' : social ? 'organic_social' : 'referral', referrer_domain: domain }
    }
  } catch { /* Empty or invalid referrer is not a source. */ }
  return { ...values, source: 'direct', medium: 'none', channel: 'direct' }
}
export function sanitizeAttribution(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return unknownAttribution()
  const result = {}
  for (const key of ['source', 'medium', 'campaign', 'content', 'term']) {
    const value = safeToken(input[key]); if (value) result[key] = value
  }
  if (typeof input.referrer_domain === 'string' && input.referrer_domain.length <= 253 && /^[a-z0-9.-]+$/i.test(input.referrer_domain)) result.referrer_domain = input.referrer_domain.toLowerCase()
  return { ...result, source: result.source ?? 'unknown', medium: result.medium ?? 'unknown', channel: CHANNELS.includes(input.channel) ? input.channel : 'unknown' }
}
const integer = (value, min, max) => Number.isInteger(value) && value >= min && value <= max
export function sanitizeEvent(input, { now = Date.now(), allowCapture = false } = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { error: 'invalid_object' }
  if (![input.event_id, input.anon_id, input.session_id].every(isUuid)) return { error: 'invalid_id' }
  const time = typeof input.ts === 'string' ? Date.parse(input.ts) : NaN
  if (typeof input.ts !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(input.ts) || !Number.isFinite(time) || new Date(time).toISOString().slice(0, 19) !== input.ts.slice(0, 19) || time > now + 5 * 60000) return { error: 'invalid_timestamp' }
  if (input.path !== '/' || !EVENT_NAMES.includes(input.event) || (input.event === 'email_capture' && !allowCapture)) return { error: 'invalid_event' }
  const version = input.schema_version === undefined ? 1 : input.schema_version
  if (![1, 2].includes(version) || (version === 1 && !['page_view', 'add_to_cart', 'email_capture'].includes(input.event))) return { error: 'invalid_version' }
  const p = input.props ?? {}, props = {}
  if (typeof p !== 'object' || Array.isArray(p)) return { error: 'invalid_props' }
  switch (input.event) {
    case 'experiment_eligible': case 'experiment_exposure':
      if (version !== 2 || p.experiment !== PRICING_EXPERIMENT || p.variant !== getVariant(PRICING_EXPERIMENT, input.anon_id)) return { error: 'invalid_experiment' }
      Object.assign(props, { experiment: PRICING_EXPERIMENT, variant: p.variant }); break
    case 'page_view': if (version === 2 && !isUuid(p.page_id)) return { error: 'invalid_props' }; if (isUuid(p.page_id)) props.page_id = p.page_id; break
    case 'engagement': if (!['active_time', 'interaction', 'conversion'].includes(p.reason)) return { error: 'invalid_props' }; props.reason = p.reason; break
    case 'session_progress':
      if (!isUuid(p.page_id) || !integer(p.sequence, 1, 1000000) || !integer(p.active_ms, 0, 86400000) || !integer(p.scroll_percent, 0, 100)) return { error: 'invalid_props' }
      Object.assign(props, { page_id: p.page_id, sequence: p.sequence, active_ms: p.active_ms, scroll_percent: p.scroll_percent }); break
    case 'scroll_depth': if (!SCROLL_STEPS.includes(p.percent)) return { error: 'invalid_props' }; props.percent = p.percent; break
    case 'email_form_view': case 'email_submit': case 'email_error':
      if (!PLACEMENTS.includes(p.placement)) return { error: 'invalid_props' }; props.placement = p.placement
      if (input.event === 'email_error') { if (!['network', 'server'].includes(p.reason)) return { error: 'invalid_props' }; props.reason = p.reason }; break
    case 'cta_click': if (!['hero', 'nav', 'closing'].includes(p.placement)) return { error: 'invalid_props' }; props.placement = p.placement; break
    case 'feature_change': if (!['temperature', 'elevation', 'sound'].includes(p.feature)) return { error: 'invalid_props' }; props.feature = p.feature; break
    case 'profile_interaction': if (!['select', 'clear'].includes(p.action)) return { error: 'invalid_props' }; props.action = p.action; break
    case 'configuration_change':
      if (p.field === 'tier' && ['cover', 'pro'].includes(p.value) || p.field === 'size' && ['Full', 'Queen', 'King', 'Cal King'].includes(p.value)) Object.assign(props, { field: p.field, value: p.value }); else return { error: 'invalid_props' }; break
    case 'add_to_cart':
      if (typeof p.sku !== 'string' || !/^DRIFT-(COVER|PRO)-(FULL|QUEEN|KING|CALKING)$/.test(p.sku) || p.quantity !== 1) return { error: 'invalid_props' }
      Object.assign(props, { sku: p.sku, quantity: 1, currency: 'USD' })
      for (const key of ['product_price_cents', 'membership_price_cents', 'value_cents']) if (integer(p[key], 0, 100000000)) props[key] = p[key]
      break
    case 'email_capture':
      if (!isUuid(p.capture_id) || ![...PLACEMENTS, 'footer', 'after_science'].includes(p.placement) || !['product_updates', 'sleep_tips'].includes(p.subscription)) return { error: 'invalid_props' }
      Object.assign(props, { capture_id: p.capture_id, placement: p.placement, subscription: p.subscription }); break
  }
  return { event: { schema_version: version, event_id: input.event_id, event: input.event, anon_id: input.anon_id, session_id: input.session_id, ts: new Date(time).toISOString(), path: '/', attribution: sanitizeAttribution(input.attribution ?? (input.utm_source ? { source: input.utm_source, medium: input.utm_medium, channel: 'unknown' } : undefined)), props } }
}
