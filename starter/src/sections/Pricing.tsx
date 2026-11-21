import { useState } from 'react'
import { pricing, profiles } from '../content'
import products from '../../../products.json'

type Props = { selectedProfile: string | null }

export function Pricing({ selectedProfile }: Props) {
  const [tier, setTier] = useState<string | null>(null)
  const [size, setSize] = useState<string | null>(null)
  const [added, setAdded] = useState(false)

  const recommended = selectedProfile
    ? profiles.cards.find((c) => c.key === selectedProfile)?.tier
    : null
  const profileLabel = selectedProfile
    ? profiles.cards.find((c) => c.key === selectedProfile)?.label
    : null

  // TODO: look up the row in products.prices for the chosen tier + size and show
  // price and compareAt. Right now it always says the same thing.
  const price = null as null | { price: number; compareAt: number }

  const ready = Boolean(tier && size)

  return (
    <section className="section" id="pricing">
      <div className="wrap">
        <h2>{pricing.heading}</h2>
        <p className="lede">{pricing.subhead}</p>
        {profileLabel && <p className="rec">Recommended for {profileLabel}</p>}

        <div className="tiers">
          {pricing.tiers.map((t) => (
            <button
              key={t.key}
              className={`tier ${t.key === tier ? 'is-selected' : ''} ${t.key === recommended ? 'is-rec' : ''}`}
              onClick={() => setTier(t.key)}
            >
              <h3>{t.name}</h3>
              <p>{t.blurb}</p>
            </button>
          ))}
        </div>

        <div className="sizes">
          {pricing.sizes.map((s) => (
            <button
              key={s}
              className={`size ${s === size ? 'is-selected' : ''}`}
              onClick={() => setSize(s)}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="price-row">
          <span className="price">{price ? `$${(price.price / 100).toFixed(0)}` : '—'}</span>
          <span className="membership">{pricing.membershipLine}</span>
        </div>

        <button
          className="btn btn-primary btn-lg"
          disabled={!ready}
          onClick={() => setAdded(true)}
        >
          {ready ? pricing.cta : pricing.ctaDisabled}
        </button>
        {added && <p className="confirmed">{pricing.confirmed}</p>}
      </div>
    </section>
  )
}
