// A sizing/risk plan for the proposed future test, not a second implemented test.
import { readFile } from 'node:fs/promises'
import { samplePerArm,guardrailSamplePerArm } from './experiment-report.mjs'

const baseline=await readFile(new URL('../../data/traffic-baseline.md',import.meta.url),'utf8')
function input(label){
 const row=baseline.split('\n').find(line=>line.startsWith(`| ${label} |`))
 if(!row)throw Error(`Missing baseline: ${label}`)
 const value=row.split('|')[2].trim()
 return value.endsWith('%')?Number(value.slice(0,-1))/100:Number(value.replaceAll(',',''))
}
const sessions=input('Sessions per week'),cart=input('Add to cart, per session'),email=input('Email capture rate, per session')
const args=process.argv.slice(2),index=args.indexOf('--eligible-per-week')
const eligible=index<0?sessions:Number(args[index+1])
if(!Number.isFinite(eligible)||eligible<=0)throw Error('Use a positive --eligible-per-week value')
const guardrailPerArm=guardrailSamplePerArm(email,.005)
console.log(JSON.stringify({
 proposal:'Move the configurator immediately after the profile picker, keeping proof and cost disclosures intact.',
 hypothesis:'An earlier path to a complete configuration increases seven-day recorded cart additions per assigned browser without an unacceptable loss of product-update leads.',
 status:'Proposed only; no second live UI or enrolled customer cohort.',
 measurement:'Independent stable rollout eligibility; balanced stable assignment before reordered content; all assigned browsers retained. Position-dependent pricing views are diagnostic, never a denominator filter.',
 source:'data/traffic-baseline.md; session rates are illustrative proxies, not established seven-day browser rates.',
 assumed_new_eligible_browsers_per_week:eligible,
 default_volume_is_unverified_session_proxy:index<0,
 proposed_email_margin_absolute:.005,
 scenarios:[.1,.2,.3].map(lift=>{
  const primaryPerArm=samplePerArm(cart,lift),total=2*Math.max(primaryPerArm,guardrailPerArm)
  return {relative_cart_mde:lift,primary_per_arm:primaryPerArm,email_guardrail_per_arm:guardrailPerArm,combined_total:total,
   weeks_at_constant_eligible_fraction:[.05,.25,1].map(fraction=>({fraction,enrollment_weeks:total/(eligible*fraction),complete_calendar_weeks_including_followup:Math.max(2,Math.ceil(total/(eligible*fraction)))+1}))}
 }),
 risk_controls:['Validate A/A assignment, attribution and exposure telemetry before enrollment.','Start at 5% of eligible browsers split 50/50; expand to 25% and 100% only after technical safety checks. Freeze the treatment and assignment key.','Maintain first-year total and required renewal disclosure. Agree the email margin with the business before launch.','Stop for broken selection/cart, wrong totals, inaccessible controls or severe errors. Pause inference for SRM/data loss. Do not declare a winner from early p-values.','Plan at least two full enrollment weeks and complete seven-day outcome windows; staged rollout will extend the optimistic duration.','Before rollout, define a business-relevant decision rule and a mature lead-quality/purchase follow-up; the local cart proxy cannot establish profit.']
},null,2))
