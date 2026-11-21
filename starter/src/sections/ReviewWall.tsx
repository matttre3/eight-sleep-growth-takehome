import { reviewWall } from '../content'

export function ReviewWall() {
  return (
    <section className="section band">
      <div className="wrap">
        <h2>{reviewWall.heading}</h2>
        <p className="lede">{reviewWall.subhead}</p>
        <div className="wall">
          {reviewWall.items.map((r) => (
            <div key={r.name} className="wall-item">
              <span className="stars">{'★'.repeat(r.stars)}{'☆'.repeat(5 - r.stars)}</span>
              <p>{r.quote}</p>
              <span className="wall-name">{r.name}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
