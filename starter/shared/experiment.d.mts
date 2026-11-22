export type Variant = 'control' | 'variant'
export const PRICING_EXPERIMENT: string
export const EXPERIMENT_ENABLED: boolean
export const CONVERSION_WINDOW_DAYS: number
export function getVariant(experiment: string, anonId: string): Variant
