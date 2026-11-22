export { getVariant, PRICING_EXPERIMENT, EXPERIMENT_ENABLED } from '../../shared/experiment.mjs'
export type { Variant } from '../../shared/experiment.mjs'
import type { Variant } from '../../shared/experiment.mjs'

/** Local visual QA only; production builds ignore overrides entirely. */
export function previewVariant(search: string, development: boolean): Variant | null {
  if (!development) return null
  const value = new URLSearchParams(search).get('preview_pricing')
  return value === 'control' || value === 'variant' ? value : null
}
