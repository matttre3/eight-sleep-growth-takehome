import { science } from '../content'

export function Science() {
  return (
    <section className="section">
      <div className="wrap split">
        <img src={science.image} alt="" loading="lazy" />
        <div>
          <h2>{science.heading}</h2>
          <p className="lede">{science.body}</p>
          <a className="link" href="#how">{science.link}</a>
        </div>
      </div>
    </section>
  )
}
