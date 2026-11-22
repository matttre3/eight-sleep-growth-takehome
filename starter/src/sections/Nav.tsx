import { track } from '../lib/analytics'
import { useCart } from '../components/CartProvider'
import { nav } from '../content'

export function Nav() {
  const cart = useCart()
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
          <button type="button" className="nav-cart" onClick={cart.open} aria-haspopup="dialog" aria-label={`Open cart, ${cart.totals.quantity} ${cart.totals.quantity === 1 ? 'item' : 'items'}`}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M3 3h2l2 12h12l2-8H6" /><circle cx="9" cy="20" r="1" /><circle cx="18" cy="20" r="1" /></svg><span>{cart.totals.quantity}</span>
          </button>
          <a className="btn btn-primary nav-cta" href="#pricing" onClick={() => { void track('cta_click', { placement: 'nav' }) }}>{nav.cta}</a>
        </div>
      </header>
    </>
  )
}
