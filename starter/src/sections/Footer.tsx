import { footer, nav } from '../content'

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-simple">
        <a className="wordmark" href="#top">{nav.wordmark}</a>
        <div className="footer-meta">
          <nav aria-label="Footer">
            {footer.links.map((link) => <a key={link} href="#top">{link}</a>)}
          </nav>
          <p>{footer.copyright}</p>
        </div>
      </div>
    </footer>
  )
}
