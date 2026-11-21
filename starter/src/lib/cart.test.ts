import { describe, expect, it } from 'vitest'
import { addToCart, cartTotals, MAX_QUANTITY, parseCart } from './cart'
import { catalog, findProduct } from './catalog'

describe('catalog and cart', () => {
  it.each(catalog.prices)('resolves $sku without depending on array ordering', (product) => {
    expect(findProduct(product.tier, product.size)).toEqual(product)
    expect(cartTotals([{ sku: product.sku, quantity: 1 }]).firstYearCents).toBe(product.price + 17900)
  })
  it('does not resolve incomplete or nonexistent configurations', () => {
    expect(findProduct(null, 'Queen')).toBeUndefined()
    expect(findProduct('pro', null)).toBeUndefined()
    expect(findProduct('unknown', 'Queen')).toBeUndefined()
  })
  it('combines repeated SKUs and applies one membership per Drift unit', () => {
    let lines = addToCart([], 'DRIFT-COVER-QUEEN')
    lines = addToCart(lines, 'DRIFT-COVER-QUEEN')
    lines = addToCart(lines, 'DRIFT-PRO-KING')
    expect(lines).toHaveLength(2)
    expect(cartTotals(lines)).toEqual({ quantity: 3, productCents: 789700, membershipCents: 53700, firstYearCents: 843400 })
    const removed = lines.filter((line) => line.sku !== 'DRIFT-COVER-QUEEN')
    expect(cartTotals(removed).quantity).toBe(1)
    expect(cartTotals([]).firstYearCents).toBe(0)
  })
  it('restores only recognized SKUs and valid quantities, ignoring untrusted prices', () => {
    expect(parseCart('{broken')).toEqual([])
    expect(parseCart(JSON.stringify({ version: 2, items: [] }))).toEqual([])
    const items = [{ sku: 'DRIFT-PRO-KING', quantity: 2, price: 1 }, { sku: 'invalid', quantity: 1 }, { sku: 'DRIFT-COVER-QUEEN', quantity: -2 }, { sku: 'DRIFT-COVER-FULL', quantity: 1.5 }]
    const restored = parseCart(JSON.stringify({ version: 1, items }))
    expect(restored).toEqual([{ sku: 'DRIFT-PRO-KING', quantity: 2 }])
    expect(cartTotals(restored).productCents).toBe(779800)
  })
  it('does not mutate the input and refuses unknown SKUs and quantity overflow', () => {
    const lines = [{ sku: 'DRIFT-COVER-FULL', quantity: MAX_QUANTITY }]
    expect(addToCart(lines, lines[0].sku)).toBe(lines)
    expect(addToCart(lines, 'invalid')).toBe(lines)
    expect(lines[0].quantity).toBe(MAX_QUANTITY)
  })
})
