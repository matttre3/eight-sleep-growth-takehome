import { nav } from '../content'

export function Nav() {
  return (
    <>
      <div className="promo">{nav.promo}</div>
      <header className="nav">
        <div className="wrap nav-inner">
          <a className="wordmark" href="#top">{nav.wordmark}</a>
          <nav className="nav-links">
            {nav.links.map((l) => (
              <a key={l.href} href={l.href}>{l.label}</a>
            ))}
          </nav>
          <a className="btn btn-primary nav-cta" href="#pricing">{nav.cta}</a>
        </div>
      </header>
    </>
  )
}
