import { createContext, useContext, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { addToCart, CART_KEY, cartTotals, parseCart } from '../lib/cart'
import type { CartLine } from '../lib/cart'
import { catalog, findSku } from '../lib/catalog'
import { track } from '../lib/analytics'

type CartContextValue = {
  lines: CartLine[]; totals: ReturnType<typeof cartTotals>; isOpen: boolean; persistent: boolean
  open: () => void; close: () => void; add: (sku: string) => boolean; remove: (sku: string) => void; clear: () => void
}
const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(() => { try { return parseCart(localStorage.getItem(CART_KEY)) } catch { return [] } })
  const current = useRef(lines)
  const [isOpen, setOpen] = useState(false)
  const [persistent, setPersistent] = useState(true)
  function save(next: CartLine[]) {
    current.current = next
    setLines(next)
    try { localStorage.setItem(CART_KEY, JSON.stringify({ version: 1, items: next })); setPersistent(true) }
    catch { setPersistent(false) }
  }
  function add(sku: string) {
    const next = addToCart(current.current, sku)
    const product = findSku(sku)
    if (next === current.current || !product) return false
    save(next)
    // Measure a confirmed cart mutation, never a button impression or a reload.
    void track('add_to_cart', {
      sku, quantity: 1, currency: catalog.currency,
      product_price_cents: product.price, membership_price_cents: catalog.membership.price,
      value_cents: product.price + catalog.membership.price,
    })
    setOpen(true)
    return true
  }
  return <CartContext.Provider value={{ lines, totals: cartTotals(lines), isOpen, persistent, open: () => setOpen(true), close: () => setOpen(false), add, remove: (sku) => save(current.current.filter((line) => line.sku !== sku)), clear: () => save([]) }}>{children}</CartContext.Provider>
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error('CartProvider is required')
  return context
}
