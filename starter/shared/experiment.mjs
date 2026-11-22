// Freeze this key, salt and split for a run. A changed treatment needs a new key.
export const PRICING_EXPERIMENT = 'pricing_reassurance_v1'
export const EXPERIMENT_ENABLED = true
export const CONVERSION_WINDOW_DAYS = 7

/** Deterministic 50/50 browser assignment, independent of sessions and email. */
export function getVariant(experiment, anonId) {
  if (typeof experiment !== 'string' || !experiment || typeof anonId !== 'string' || !anonId) throw new Error('Experiment and visitor identity are required.')
  let hash = 2166136261
  for (const char of `seven-sleep:v1:${experiment}:${anonId.toLowerCase()}`) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  return (hash >>> 0) < 0x80000000 ? 'control' : 'variant'
}
