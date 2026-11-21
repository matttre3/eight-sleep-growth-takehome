import { advisory } from '../content'

export function Advisory() {
  return (
    <section className="section">
      <div className="wrap">
        <h2>{advisory.heading}</h2>
        <div className="people">
          {advisory.people.map((p) => (
            <div key={p.name} className="person">
              <h3>{p.name}</h3>
              <p>{p.line}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
