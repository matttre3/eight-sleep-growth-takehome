import { footer, nav } from '../content'
import { identify } from '../lib/analytics'

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-inner">
        <div>
          <h3>{footer.newsletter.heading}</h3>
          <form
            className="newsletter"
            onSubmit={(e) => {
              e.preventDefault()
            }}
          >
            <input
              type="email"
              placeholder={footer.newsletter.placeholder}
              onBlur={(e) => identify(e.target.value)}
            />
            <button className="btn" type="submit">{footer.newsletter.cta}</button>
          </form>
        </div>
        <div className="footer-meta">
          <span className="wordmark">{nav.wordmark}</span>
          <nav>
            {footer.links.map((l) => (
              <a key={l} href="#top">{l}</a>
            ))}
          </nav>
          <p>{footer.copyright}</p>
        </div>
      </div>
    </footer>
  )
}
