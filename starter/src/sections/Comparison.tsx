import { useState } from 'react'
import { comparison } from '../content'
import { Select } from '../components/Select'

function ComparisonTable({ productIndexes }: { productIndexes: number[] }) {
  return (
    <table className="comparison-table" aria-labelledby="comparison-heading" aria-describedby="comparison-note">
      <colgroup>
        <col className="comparison-feature-col" />
        {productIndexes.map((index) => <col key={index} />)}
      </colgroup>
      <thead>
        <tr>
          <th scope="col" aria-label="Feature" />
          {productIndexes.map((index) => (
            <th key={index} scope="col">{comparison.products[index]}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {comparison.rows.map((row) => (
          <tr key={row.feature}>
            <th scope="row">{row.feature}</th>
            {productIndexes.map((index) => (
              <td key={index}>{row.values[index]}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function Comparison() {
  const [competitor, setCompetitor] = useState(1)

  return (
    <section className="section comparison" aria-labelledby="comparison-heading">
      <div className="wrap">
        <h2 id="comparison-heading">{comparison.heading}</h2>
        <p className="lede">{comparison.subhead}</p>
        <div className="comparison-frame comparison-desktop">
          <ComparisonTable productIndexes={[0, 1, 2]} />
        </div>
        <div className="comparison-mobile">
          <div className="comparison-mobile-header">
            <div className="comparison-reference">
              <span className="comparison-header-label">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <rect x="5" y="10" width="14" height="11" rx="2" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                </svg>
                Reference
              </span>
              <strong>{comparison.products[0]}</strong>
            </div>
            <Select
              label="Compare with"
              value={String(competitor)}
              options={comparison.products.slice(1).map((product, index) => ({ value: String(index + 1), label: product }))}
              onChange={(value) => setCompetitor(Number(value))}
            />
          </div>
          <dl className="comparison-pairs" aria-describedby="comparison-note">
            {comparison.rows.map((row) => (
              <div className="comparison-pair" key={row.feature}>
                <dt>{row.feature}</dt>
                {[0, competitor].map((index) => (
                  <dd key={index}>
                    <span>{comparison.products[index]}</span>
                    <strong>{row.values[index]}</strong>
                  </dd>
                ))}
              </div>
            ))}
          </dl>
        </div>
        <p className="footnote" id="comparison-note">{comparison.footnote}</p>
      </div>
    </section>
  )
}
