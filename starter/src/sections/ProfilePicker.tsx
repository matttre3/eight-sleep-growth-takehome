import { profiles } from '../content'

type Props = {
  selected: string | null
  onSelect: (key: string | null) => void
}

export function ProfilePicker({ selected, onSelect }: Props) {
  return (
    <section className="section">
      <div className="wrap">
        <h2>{profiles.heading}</h2>
        <p className="lede">{profiles.subhead}</p>
        <div className="cards">
          {profiles.cards.map((c) => (
            <button
              key={c.key}
              className={`card ${c.key === selected ? 'is-selected' : ''}`}
              aria-pressed={c.key === selected}
              onClick={() => onSelect(c.key === selected ? null : c.key)}
            >
              <h3>{c.label}</h3>
              <p>{c.body}</p>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
