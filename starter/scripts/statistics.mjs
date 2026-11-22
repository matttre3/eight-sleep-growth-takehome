// Reporting primitives: Wilson rates, Newcombe independent-rate differences,
// and a one-degree-of-freedom Pearson allocation check. No runtime dependency.
const z95 = 1.959963984540054

export function rate(successes, total) {
  if (!Number.isInteger(total) || !Number.isInteger(successes) || successes < 0 || successes > total) throw Error('Invalid binomial counts')
  if (!total) return { successes, total, rate: null, interval_95: null }
  const p = successes / total, d = 1 + z95 * z95 / total
  const center = (p + z95 * z95 / (2 * total)) / d
  const half = z95 * Math.sqrt(p * (1-p) / total + z95 * z95 / (4 * total * total)) / d
  return { successes, total, rate: p, interval_95: [Math.max(0, center-half), Math.min(1, center+half)] }
}

export function difference(control, variant) {
  if (control.rate === null || variant.rate === null) return null
  const delta = variant.rate - control.rate
  return { absolute: delta, relative: control.rate ? delta / control.rate : null, interval_95: [
    Math.max(-1, delta-Math.hypot(variant.rate-variant.interval_95[0], control.interval_95[1]-control.rate)),
    Math.min(1, delta+Math.hypot(variant.interval_95[1]-variant.rate, control.rate-control.interval_95[0])),
  ] }
}

// Numerical Recipes erfc approximation: keeps small upper-tail probabilities
// instead of subtracting a rounded CDF from 1. Tested against independent values.
export function erfc(x) {
  if (x===0) return 1
  const t = 1/(1+.5*Math.abs(x))
  const tail = t*Math.exp(-x*x-1.26551223+t*(1.00002368+t*(.37409196+t*(.09678418+t*(-.18628806+t*(.27886807+t*(-1.13520398+t*(1.48851587+t*(-.82215223+t*.17087277)))))))))
  return Math.max(0, Math.min(2, x >= 0 ? tail : 2-tail))
}

function logErfcPositive(x) {
  const t=1/(1+.5*x)
  return Math.log(t)-x*x-1.26551223+t*(1.00002368+t*(.37409196+t*(.09678418+t*(-.18628806+t*(.27886807+t*(-1.13520398+t*(1.48851587+t*(-.82215223+t*.17087277))))))))
}

export function srm(control, variant, controlFraction = .5) {
  if (![control,variant].every(n => Number.isInteger(n) && n >= 0) || !(controlFraction > 0 && controlFraction < 1)) throw Error('Invalid allocation counts')
  const n = control+variant
  if (!n) return { control, variant, chi_squared: null, p_value: null, alert: false }
  const chi = (control-n*controlFraction)**2/(n*controlFraction*(1-controlFraction))
  const p = Math.min(1,erfc(Math.sqrt(chi/2)))
  return { control, variant, expected_control_fraction: controlFraction, chi_squared: chi, p_value: p, log10_p_value: chi===0?0:logErfcPositive(Math.sqrt(chi/2))/Math.LN10, p_underflows_double: p===0, alert: p < .001 }
}

/** Ordinary percentile bootstrap of independent user rows, with fixed group sizes. */
export function bootstrapMeanDifference(control,variant,{repetitions=2000,seed=20260815}={}) {
  if(!control.length||!variant.length||!Number.isInteger(repetitions)||repetitions<100)throw Error('Invalid bootstrap inputs')
  let state=seed>>>0
  if(!state)throw Error('Bootstrap seed must be nonzero')
  const random=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return(state>>>0)/4294967296}
  const deltas=[]
  for(let iteration=0;iteration<repetitions;iteration++){
    let a=0,b=0
    for(let i=0;i<control.length;i++)a+=control[Math.floor(random()*control.length)]
    for(let i=0;i<variant.length;i++)b+=variant[Math.floor(random()*variant.length)]
    deltas.push(b/variant.length-a/control.length)
  }
  deltas.sort((a,b)=>a-b)
  const quantile=p=>{const position=(deltas.length-1)*p,lower=Math.floor(position),fraction=position-lower;return deltas[lower]+fraction*(deltas[Math.min(lower+1,deltas.length-1)]-deltas[lower])}
  return {interval_95:[quantile(.025),quantile(.975)],repetitions,seed,method:'Independent row resampling with replacement, fixed observed group sizes, percentile interval; does not repair selection bias or follow-up.'}
}

export function meanDifference(control, variant) {
  const mean = values => values.length ? values.reduce((a,b)=>a+b,0)/values.length : null
  const a=mean(control), b=mean(variant)
  const variance = (values,average) => values.length > 1 ? values.reduce((sum,x)=>sum+(x-average)**2,0)/(values.length-1) : null
  const va=variance(control,a), vb=variance(variant,b)
  if (a===null || b===null) return { control_mean:a, variant_mean:b, absolute:null, relative:null, interval_95:null }
  const delta=b-a, se=va===null || vb===null ? null : Math.sqrt(va/control.length+vb/variant.length)
  return { control_mean:a, variant_mean:b, absolute:delta, relative:a ? delta/a : null, interval_95:se===null ? null : [delta-z95*se,delta+z95*se], method:'Large-sample independent-means normal interval; includes zero-revenue users.' }
}
