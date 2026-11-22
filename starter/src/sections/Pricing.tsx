import { useExposure, useQualifiedView } from '../lib/useExposure'
import { getExperimentVisitor, track, trackExperiment } from '../lib/analytics'
import { EXPERIMENT_ENABLED, getVariant, PRICING_EXPERIMENT, previewVariant } from '../lib/experiment'
import { useEffect, useRef, useState } from 'react'
import { pricing, profiles } from '../content'
import { catalog, findProduct, formatMoney } from '../lib/catalog'
import { useCart } from '../components/CartProvider'
import { PurchaseReassurance } from '../components/PurchaseReassurance'

type Props = { selectedProfile: string | null }

export function Pricing({ selectedProfile }: Props) {
  const [tier, setTier] = useState<string | null>(null)
  const [size, setSize] = useState<string | null>(null)
  const [error, setError] = useState('')
  const cart = useCart()
  const pricingRef = useRef<HTMLElement>(null)
  const reassuranceRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const [experiment] = useState(() => {
    const preview = previewVariant(location.search, import.meta.env.DEV)
    if (preview) return { enabled: false, variant: preview }
    const visitor = getExperimentVisitor()
    const enabled = EXPERIMENT_ENABLED && visitor.persistent
    return { enabled, variant: enabled ? getVariant(PRICING_EXPERIMENT, visitor.anonId) : 'control' }
  })
  const recordEligibility = () => { if (experiment.enabled) void trackExperiment('experiment_eligible') }
  // Every persistent visitor is enrolled before the difference is reached.
  // Actual CTA/reassurance exposure is a separate diagnostic, not a filter.
  useEffect(() => { if (experiment.enabled) void trackExperiment('experiment_eligible') }, [experiment.enabled])
  useQualifiedView(experiment.variant === 'variant' ? reassuranceRef : buttonRef, () => {
    if (experiment.enabled) void trackExperiment('experiment_exposure')
  }, experiment.enabled, 1)
  useExposure(pricingRef, 'pricing_view')
  const profile = profiles.cards.find((item) => item.key === selectedProfile)
  useEffect(() => { if (profile) setTier(profile.tier) }, [profile])
  const product = findProduct(tier, size)

  return (
    <section ref={pricingRef} className="section configurator" id="pricing" aria-labelledby="pricing-heading">
      <div className="wrap">
        <h2 id="pricing-heading">{pricing.heading}</h2>
        <p className="lede">Choose your Drift and size. Every configuration requires an annual Autopilot membership.</p>
        {profile && <p className="rec">Recommended for {profile.label}</p>}
        <fieldset className="configurator-group"><legend>Choose your Drift</legend><div className="tiers">
          {pricing.tiers.map((item) => <label key={item.key} className={`tier ${item.key === tier ? 'is-selected' : ''}`}>
            <input className="sr-only" name="drift-tier" type="radio" value={item.key} checked={tier === item.key} onChange={() => { recordEligibility(); setTier(item.key); setError(''); void track('configuration_change', { field: 'tier', value: item.key }) }} />
            {profile?.tier === item.key && <span className="tier-recommendation">Recommended</span>}
            <span className="tier-title">{item.name}</span><span className="tier-blurb">{item.blurb}</span>
          </label>)}
        </div></fieldset>
        <fieldset className="configurator-group"><legend>Choose your size</legend><div className="sizes">
          {pricing.sizes.map((item) => <label key={item} className={`size ${item === size ? 'is-selected' : ''}`}><input className="sr-only" type="radio" name="drift-size" value={item} checked={size === item} onChange={() => { recordEligibility(); setSize(item); setError(''); void track('configuration_change', { field: 'size', value: item }) }} /><span>{item}</span></label>)}
        </div></fieldset>
        <div className="configurator-summary" aria-live="polite" aria-atomic="true">
          {product ? <>
            <div className="price-row"><span className="price">{formatMoney(product.price)}</span><s className="compare-at"><span className="sr-only">Previous product price </span>{formatMoney(product.compareAt)}</s></div>
            <dl className="pricing-breakdown"><div><dt>Required Autopilot · first year</dt><dd>{formatMoney(catalog.membership.price)}</dd></div><div className="pricing-total"><dt>First-year total</dt><dd>{formatMoney(product.price + catalog.membership.price)}</dd></div></dl>
            <p className="membership">Product + first year of Autopilot. Membership renews at {formatMoney(catalog.membership.price)}/year.</p>
          </> : <p className="configurator-placeholder">Choose a Drift and a size to see your price and first-year total.</p>}
        </div>
        <button ref={buttonRef} className="btn btn-primary btn-lg" type="button" disabled={!product} onClick={() => { recordEligibility(); if (product && !cart.add(product.sku)) setError('You have reached the maximum quantity for this configuration.') }}> {product ? pricing.cta : pricing.ctaDisabled}</button>
        {error && <p role="alert">{error}</p>}
        {experiment.variant === 'variant' && <PurchaseReassurance exposureRef={reassuranceRef} />}
      </div>
    </section>
  )
}
