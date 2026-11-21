import { catalog, findSku } from './catalog'

export type CartLine = { sku: string; quantity: number }
export const CART_KEY = 'ss_cart_v1'
export const MAX_QUANTITY = 99

export function parseCart(raw: string | null): CartLine[] {
  if (!raw) return []
  try {
    const data = JSON.parse(raw)
    if (data.version !== 1 || !Array.isArray(data.items)) return []
    const lines = new Map<string, number>()
    for (const item of data.items) {
      if (!item || typeof item.sku !== 'string' || !findSku(item.sku) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > MAX_QUANTITY) continue
      lines.set(item.sku, Math.min(MAX_QUANTITY, (lines.get(item.sku) ?? 0) + item.quantity))
    }
    return [...lines].map(([sku, quantity]) => ({ sku, quantity }))
  } catch { return [] }
}

export function addToCart(lines: CartLine[], sku: string): CartLine[] {
  if (!findSku(sku)) return lines
  const existing = lines.find((line) => line.sku === sku)
  if (existing && existing.quantity >= MAX_QUANTITY) return lines
  return existing ? lines.map((line) => line.sku === sku ? { ...line, quantity: line.quantity + 1 } : line) : [...lines, { sku, quantity: 1 }]
}

export function cartTotals(lines: CartLine[]) {
  let productCents = 0
  let quantity = 0
  for (const line of lines) {
    const product = findSku(line.sku)
    if (product) { productCents += product.price * line.quantity; quantity += line.quantity }
  }
  const membershipCents = quantity * catalog.membership.price
  return { quantity, productCents, membershipCents, firstYearCents: productCents + membershipCents }
}
