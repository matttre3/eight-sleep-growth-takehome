// Experiment assignment.
//
// This is as far as we got. It picks a variant and that is all it does. There is
// no exposure event, and nothing stops the control flashing before the variant
// paints. Both of those are yours.

export type Variant = 'control' | 'variant'

export function getVariant(_experiment: string): Variant {
  return Math.random() < 0.5 ? 'control' : 'variant'
}
