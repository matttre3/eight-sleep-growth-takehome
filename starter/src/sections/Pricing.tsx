import { useExposure } from '../lib/useExposure'
import { track } from '../lib/analytics'
import { useEffect, useRef, useState } from 'react'
import { pricing, profiles } from '../content'
import { catalog, findProduct, formatMoney } from '../lib/catalog'
import { useCart } from '../components/CartProvider'

type Props = { selectedProfile: string | null }

export function Pricing({ selectedProfile }: Props) {
  const [tier, setTier] = useState<string | null>(null)
  const [size, setSize] = useState<string | null>(null)
  const [error, setError] = useState('')
  const cart = useCart()
  const pricingRef = useRef<HTMLElement>(null)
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
            <input className="sr-only" name="drift-tier" type="radio" value={item.key} checked={tier === item.key} onChange={() => { setTier(item.key); setError(''); void track('configuration_change', { field: 'tier', value: item.key }) }} />
            {profile?.tier === item.key && <span className="tier-recommendation">Recommended</span>}
            <span className="tier-title">{item.name}</span><span className="tier-blurb">{item.blurb}</span>
          </label>)}
        </div></fieldset>
        <fieldset className="configurator-group"><legend>Choose your size</legend><div className="sizes">
          {pricing.sizes.map((item) => <label key={item} className={`size ${item === size ? 'is-selected' : ''}`}><input className="sr-only" type="radio" name="drift-size" value={item} checked={size === item} onChange={() => { setSize(item); setError(''); void track('configuration_change', { field: 'size', value: item }) }} /><span>{item}</span></label>)}
        </div></fieldset>
        <div className="configurator-summary" aria-live="polite" aria-atomic="true">
          {product ? <>
            <div className="price-row"><span className="price">{formatMoney(product.price)}</span><s className="compare-at"><span className="sr-only">Previous product price </span>{formatMoney(product.compareAt)}</s></div>
            <dl className="pricing-breakdown"><div><dt>Required Autopilot · first year</dt><dd>{formatMoney(catalog.membership.price)}</dd></div><div className="pricing-total"><dt>First-year total</dt><dd>{formatMoney(product.price + catalog.membership.price)}</dd></div></dl>
            <p className="membership">Product + first year of Autopilot. Membership renews at {formatMoney(catalog.membership.price)}/year.</p>
          </> : <p className="configurator-placeholder">Choose a Drift and a size to see your price and first-year total.</p>}
        </div>
        <button className="btn btn-primary btn-lg" type="button" disabled={!product} onClick={() => { if (product && !cart.add(product.sku)) setError('You have reached the maximum quantity for this configuration.') }}> {product ? pricing.cta : pricing.ctaDisabled}</button>
        {error && <p role="alert">{error}</p>}
      </div>
    </section>
  )
}
