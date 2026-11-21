import { trust } from '../content'

export function TrustBar() {
  return (
    <section className="trust">
      <div className="wrap trust-grid">
        {trust.map((t) => (
          <div key={t.title} className="trust-item">
            <h3>{t.title}</h3>
            <p>{t.body}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
