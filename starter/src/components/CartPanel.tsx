import { useEffect, useRef } from 'react'
import { useCart } from './CartProvider'
import { findSku, formatMoney, productName } from '../lib/catalog'

export function CartPanel() {
  const cart = useCart()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (!cart.isOpen) { if (dialog.open) dialog.close(); return }
    if (!dialog.open) { dialog.showModal(); closeRef.current?.focus() }
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previous }
  }, [cart.isOpen])
  useEffect(() => {
    if (cart.isOpen && document.activeElement === document.body) closeRef.current?.focus()
  }, [cart.lines, cart.isOpen])

  return (
    <dialog className="cart-panel" ref={dialogRef} aria-labelledby="cart-heading" onKeyDown={(event) => {
      if (event.key !== 'Tab') return
      const controls = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter((element) => element.getClientRects().length)
      const first = controls[0]
      const last = controls[controls.length - 1]
      if ((!event.shiftKey && document.activeElement === last) || (event.shiftKey && document.activeElement === first)) {
        event.preventDefault()
        const target = event.shiftKey ? last : first
        target?.focus()
      }
    }} onCancel={(event) => { event.preventDefault(); cart.close() }} onClick={(event) => {
      if (event.target !== event.currentTarget) return
      const rect = event.currentTarget.getBoundingClientRect()
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) cart.close()
    }}>
      <div className="cart-panel-inner">
        <div className="cart-panel-header"><h2 id="cart-heading">Your cart <span>({cart.totals.quantity})</span></h2><button ref={closeRef} type="button" className="cart-close" onClick={cart.close} aria-label="Close cart"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></button></div>
        {cart.lines.length === 0 ? <div className="cart-empty"><p>Your cart is empty.</p><button type="button" className="btn btn-primary" onClick={() => { cart.close(); document.getElementById('pricing')?.scrollIntoView({ behavior: 'instant' }) }}>Explore the Drift</button></div> : <>
          <ul className="cart-items">{cart.lines.map((line) => {
            const product = findSku(line.sku)!
            return <li key={line.sku} className="cart-item"><div><h3>{productName(product)}</h3><p>{product.size} · Quantity {line.quantity}</p><span>{formatMoney(product.price)} each</span></div><div className="cart-item-actions"><strong>{formatMoney(product.price * line.quantity)}</strong><button type="button" className="cart-text-button" onClick={() => cart.remove(line.sku)} aria-label={`Remove ${productName(product)}, ${product.size}`}>Remove</button></div></li>
          })}</ul>
          <dl className="cart-totals"><div><dt>Drift products</dt><dd>{formatMoney(cart.totals.productCents)}</dd></div><div><dt>Autopilot · first year<span>{cart.totals.quantity} membership{cart.totals.quantity === 1 ? '' : 's'}, one per Drift</span></dt><dd>{formatMoney(cart.totals.membershipCents)}</dd></div><div className="cart-total"><dt>First-year total</dt><dd>{formatMoney(cart.totals.firstYearCents)}</dd></div></dl>
          <p className="cart-renewal">Autopilot renews at {formatMoney(cart.totals.membershipCents)}/year for {cart.totals.quantity === 1 ? 'this Drift' : 'these Drifts'}.</p>
          <div className="cart-panel-footer"><button type="button" className="btn" onClick={cart.close}>Continue exploring</button><button type="button" className="cart-text-button" onClick={cart.clear}>Clear cart</button></div>
        </>}
        {!cart.persistent && <p className="cart-storage-notice" role="status">Your cart is available on this page, but this browser could not save it for your next visit.</p>}
      </div>
    </dialog>
  )
}
