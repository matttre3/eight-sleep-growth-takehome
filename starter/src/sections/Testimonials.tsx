import { testimonials } from '../content'

export function Testimonials() {
  return (
    <section className="section" id="reviews">
      <div className="wrap">
        <h2>{testimonials.heading}</h2>
        <div className="quotes">
          {testimonials.items.map((t) => (
            <figure key={t.name} className="quote">
              <blockquote>{t.quote}</blockquote>
              <figcaption>
                {t.name} <span>{t.date}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
