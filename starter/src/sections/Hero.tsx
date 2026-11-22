import { track } from '../lib/analytics'
import { hero } from '../content'

export function Hero() {
  return (
    <section className="hero" id="top">
      <img className="hero-bg" src="/images/hero-bg.jpg" alt="" />
      <div className="wrap hero-inner">
        <p className="eyebrow">{hero.eyebrow}</p>
        <h1>{hero.headline}</h1>
        <p className="lede">{hero.subhead}</p>
        <a className="btn btn-primary btn-lg" href="#pricing" onClick={() => { void track('cta_click', { placement: 'hero' }) }}>{hero.cta}</a>
      </div>
    </section>
  )
}
