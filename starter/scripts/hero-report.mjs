// Historical analysis only: never joins the new pricing experiment's telemetry.
import { readFile, writeFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { rate, difference, srm, meanDifference, bootstrapMeanDifference } from './statistics.mjs'

const day=86400000
const binary=['bounced','email_capture','hero_cta_click','pricing_view','add_to_cart','purchase']
const columns=['user_id','bucketed_at','experiment','variant','browser','device','country','channel',...binary,'revenue_cents']

/** Quoted fields, escaped quotes, CRLF and embedded line breaks; fail on broken CSV. */
export function parseCsv(text) {
  const rows=[];let row=[],field='',quoted=false,closed=false
  const fieldEnd=()=>{row.push(field);field='';closed=false}
  const rowEnd=()=>{fieldEnd();if(row.some(value=>value!==''))rows.push(row);row=[]}
  for(let i=0;i<text.length;i++){
    const c=text[i]
    if(quoted){if(c==='"'){if(text[i+1]==='"'){field+='"';i++}else{quoted=false;closed=true}}else field+=c;continue}
    if(c===','){fieldEnd();continue}
    if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;rowEnd();continue}
    if(closed)throw Error('Unexpected content after closing CSV quote')
    if(c==='"'){if(field)throw Error('Unexpected CSV quote');quoted=true;continue}
    field+=c
  }
  if(quoted)throw Error('Unclosed CSV quote')
  if(field||row.length||closed)rowEnd()
  const header=rows.shift()
  if(!header||header.join(',')!==columns.join(','))throw Error('Unexpected historical CSV schema')
  return rows.map((values,index)=>{
    if(values.length!==header.length)throw Error(`Wrong field count at CSV record ${index+2}`)
    return Object.fromEntries(header.map((name,i)=>[name,values[i]]))
  })
}

export function validateRows(input,meta,asOf) {
  const start=Date.parse(meta.started_at),end=Date.parse(meta.ended_at),now=Date.parse(asOf),seen=new Set()
  if(![start,end,now].every(Number.isFinite)||start>=end||end>now)throw Error('Invalid metadata or analysis date')
  if(!input.length)throw Error('Historical dataset is empty')
  return input.map((raw,index)=>{
    if(columns.some(key=>typeof raw[key]!=='string'||!raw[key].trim()))throw Error(`Missing field at row ${index+1}`)
    if(seen.has(raw.user_id))throw Error(`Duplicate historical user at row ${index+1}`)
    seen.add(raw.user_id)
    const ts=Date.parse(raw.bucketed_at)
    if(!Number.isFinite(ts)||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(raw.bucketed_at)||new Date(ts).toISOString().slice(0,19)!==raw.bucketed_at.slice(0,19)||ts<start||ts>=end)throw Error(`Invalid historical date at row ${index+1}`)
    if(raw.experiment!==meta.experiment||!['control','variant'].includes(raw.variant))throw Error(`Invalid experiment/group at row ${index+1}`)
    if(binary.some(key=>!['0','1'].includes(raw[key]))||!/^\d+$/.test(raw.revenue_cents)||!Number.isSafeInteger(Number(raw.revenue_cents)))throw Error(`Invalid outcome at row ${index+1}`)
    return {...raw,...Object.fromEntries([...binary,'revenue_cents'].map(key=>[key,Number(raw[key])]))}
  })
}

export function summarize(rows,controlFraction=.5) {
  const a=rows.filter(row=>row.variant==='control'),b=rows.filter(row=>row.variant==='variant')
  const metrics=Object.fromEntries(binary.map(key=>{
    const control=rate(a.reduce((s,row)=>s+row[key],0),a.length),variant=rate(b.reduce((s,row)=>s+row[key],0),b.length)
    return [key,{control,variant,difference:difference(control,variant)}]
  }))
  return {control:a.length,variant:b.length,srm:srm(a.length,b.length,controlFraction),metrics,
    revenue_per_exposed_user_usd:meanDifference(a.map(row=>row.revenue_cents/100),b.map(row=>row.revenue_cents/100))}
}

export function heroReport(input,meta,{asOf='2026-08-15T00:00:00Z',bootstrapRepetitions=0}={}) {
  const rows=validateRows(input,meta,asOf),split=meta.intended_split?.control
  if(!(split>0&&split<1)||Math.abs(meta.intended_split.variant+split-1)>1e-12)throw Error('Invalid intended allocation')
  const slice=(predicate)=>summarize(rows.filter(predicate),split)
  const groupBy=key=>Object.fromEntries([...new Set(rows.map(row=>row[key]))].sort().map(value=>[value,slice(row=>row[key]===value)]))
  // Only the date of the fix is supplied. Keep its entire day separate.
  const period=row=>row.bucketed_at<'2026-07-24T00:00:00Z'?'before_fix_day':row.bucketed_at<'2026-07-25T00:00:00Z'?'fix_day':'after_fix_day'
  const periods=Object.fromEntries(['before_fix_day','fix_day','after_fix_day'].map(value=>[value,slice(row=>period(row)===value)]))
  const periodBrowser=Object.fromEntries(Object.keys(periods).map(value=>[value,Object.fromEntries(['safari','non_safari'].map(browser=>[browser,slice(row=>period(row)===value&&(row.browser==='safari')===(browser==='safari'))]))]))
  const dates=rows.map(row=>row.bucketed_at).sort()
  const ageByGroup=Object.fromEntries(['control','variant'].map(variant=>{
    const group=rows.filter(row=>row.variant===variant)
    return [variant,{users:group.length,...Object.fromEntries([7,11,34].map(days=>[`at_least_${days}_days_since_bucketing`,group.filter(row=>(Date.parse(asOf)-Date.parse(row.bucketed_at))/day>=days).length]))}]
  }))
  const overall=summarize(rows,split)
  if(bootstrapRepetitions)overall.revenue_per_exposed_user_usd.bootstrap=bootstrapMeanDifference(rows.filter(row=>row.variant==='control').map(row=>row.revenue_cents/100),rows.filter(row=>row.variant==='variant').map(row=>row.revenue_cents/100),{repetitions:bootstrapRepetitions})
  return {experiment:meta.experiment,analysis_as_of:asOf,
    recommendation:{action:'HOLD: keep control; do not ship hero_ecap_v3 for the Labor Day push',
      confidence:'High confidence that this export does not establish a safe causal win; no numerical probability of a winning treatment is claimed.',
      scope:'Case-specific recommendation for the supplied hero_ecap_v3 export. Alternative inputs recompute estimates; the verdict must be reviewed, not used as an automatic decision engine.',
      reasons:[overall.srm.alert?'Severe allocation mismatch among recorded exposures. Inspect period_by_safari for localization; root cause is not identifiable from this export.':'No overall SRM alert on this input; reassess the case-specific interpretation before reuse.',
        'In the supplied data bounce rises despite email lift; cart is inconclusive and the positive nominal revenue interval cannot establish causal safety with invalid exposure sampling.',
        'The offer and placement change together; purchase follow-up and net discount/margin accounting are not specified.'],
      change_my_mind:['Reconcile independent assignment logs, rendered variants and collector records by browser/day, including missing exposures; explain or repair the mismatch.',
        'Recover outcomes on a common observation window without excluding people based on treatment-affected exposure, or rerun a clean stable-key 50/50 test after an A/A telemetry check.',
        'Predefine acceptable bounce/cart/lead-quality and economic margins; show a repeatable email gain with guardrails within those margins and mature downstream economics.']},
    quality:{rows:rows.length,unique_users:rows.length,duplicates:0,missing_fields:0,invalid_outcomes:0,
      earliest_bucket:dates[0],latest_bucket:dates.at(-1),
      revenue_purchase_disagreements:rows.filter(row=>(row.revenue_cents>0)!==!!row.purchase).length,
      funnel_order_flag_disagreements:{purchase_without_cart:rows.filter(row=>row.purchase&&!row.add_to_cart).length,cart_without_pricing:rows.filter(row=>row.add_to_cart&&!row.pricing_view).length,pricing_without_hero_click:rows.filter(row=>row.pricing_view&&!row.hero_cta_click).length},
      validation:'No invalid records silently dropped: script rejects malformed/duplicate records.'},
    overall,periods,period_by_safari:periodBrowser,
    by_day:Object.fromEntries([...new Set(rows.map(row=>row.bucketed_at.slice(0,10)))].sort().map(date=>[date,slice(row=>row.bucketed_at.startsWith(date))])),
    by_browser:groupBy('browser'),by_device:groupBy('device'),by_channel:groupBy('channel'),by_country:groupBy('country'),
    follow_up:{age_by_group:ageByGroup,definition:'Time since bucketed_at at the exercise date, not known outcome follow-up. No per-outcome timestamp or extraction cutoff is supplied.',purchase_lag_from_baseline:{median_days:11,p90_days:34},limitations:'No entrant has 34 days since bucketing by August 15. Do not label a non-purchase a mature failure or compare late entrants as if equally followed.'},
    interpretation:{basis:'One recorded exposed user per row; not all assigned visitors, and not sessions.',
      intervals:'Nominal pointwise 95% Wilson/Newcombe for binary outcomes; large-sample independent-means interval for revenue including zeros. Conditional on the observed rows, not bias-adjusted causal intervals.',
      srm:'Two-sided Pearson goodness-of-fit, df=1; alert at p<0.001. Browser/day/period analyses are exploratory, with no multiple-comparison winner selection.',
      fix_boundary:'July 24 is a transition day because the exact deployment time is unknown. Before/after comparisons cannot identify the effect of the fix.',
      limits:['Do not treat non-significant cart/revenue differences as equivalence.','Removing Safari/post-fix users does not repair or prove the full experiment.','Do not calculate lead-to-cart timing from aggregate flags; action timestamps are absent.','A gain in email capture does not establish qualified leads, purchase lift, or profit.']}}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const args=process.argv.slice(2)
  const option=name=>{const i=args.indexOf(name);if(i<0)return undefined;if(!args[i+1]||args[i+1].startsWith('--'))throw Error(`Missing ${name} value`);return args[i+1]}
  const csv=option('--input')??fileURLToPath(new URL('../../data/experiment_hero_ecap_v3.csv.gz',import.meta.url))
  const metadata=option('--meta')??fileURLToPath(new URL('../../data/experiment_hero_ecap_v3.meta.json',import.meta.url))
  const packed=await readFile(csv),meta=JSON.parse(await readFile(metadata,'utf8'))
  const report=heroReport(parseCsv(gunzipSync(packed).toString('utf8')),meta,{asOf:option('--now')??'2026-08-15T00:00:00Z',bootstrapRepetitions:2000})
  report.source={csv:'data/experiment_hero_ecap_v3.csv.gz',compressed_sha256:createHash('sha256').update(packed).digest('hex'),metadata:meta}
  const result=JSON.stringify(report,null,2)+'\n'
  if(option('--output'))await writeFile(option('--output'),result)
  else process.stdout.write(result)
}
