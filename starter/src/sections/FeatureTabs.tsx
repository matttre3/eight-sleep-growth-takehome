import { track } from '../lib/analytics'
import { useState } from 'react'
import { features } from '../content'

export function FeatureTabs() {
  const [active, setActive] = useState(features.tabs[0].key)
  const tab = features.tabs.find((t) => t.key === active)!

  return (
    <section className="section" id="how">
      <div className="wrap">
        <h2>{features.heading}</h2>
        <div className="tabs" role="tablist">
          {features.tabs.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={t.key === active}
              className={`tab ${t.key === active ? 'is-active' : ''}`}
              onClick={() => { if (t.key !== active) { setActive(t.key); void track('feature_change', { feature: t.key }) } }}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="tab-panel">
          <img src={tab.image} alt="" loading="lazy" />
          <p className="lede">{tab.body}</p>
        </div>
      </div>
    </section>
  )
}
