import products from '../../../products.json'

export const catalog = products
export type Product = typeof products.prices[number]
export const formatMoney = (cents: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: products.currency, maximumFractionDigits: 0 }).format(cents / 100)
export const findProduct = (tier: string | null, size: string | null) => products.prices.find((product) => product.tier === tier && product.size === size)
export const findSku = (sku: string) => products.prices.find((product) => product.sku === sku)
export const productName = (product: Product) => products.tiers.find((tier) => tier.key === product.tier)?.name ?? 'Drift'
