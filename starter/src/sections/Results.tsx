import { results } from '../content'

export function Results() {
  return (
    <section className="section band">
      <div className="wrap">
        <h2>{results.heading}</h2>
        <div className="stats">
          {results.stats.map((s) => (
            <div key={s.label} className="stat">
              <span className="stat-value">{s.value}</span>
              <span className="stat-label">{s.label}</span>
            </div>
          ))}
        </div>
        <p className="footnote">{results.footnote}</p>
      </div>
    </section>
  )
}
