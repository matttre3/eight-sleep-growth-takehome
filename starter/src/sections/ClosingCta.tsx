import { track } from '../lib/analytics'
import { closing } from '../content'

export function ClosingCta() {
  return (
    <section className="closing">
      <img className="closing-bg" src={closing.image} alt="" loading="lazy" />
      <div className="wrap closing-inner">
        <h2>{closing.headline}</h2>
        <a className="btn btn-primary btn-lg" href="#pricing" onClick={() => { void track('cta_click', { placement: 'closing' }) }}>{closing.cta}</a>
      </div>
    </section>
  )
}
